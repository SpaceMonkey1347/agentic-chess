import { randomBot, switchableBot } from './game.ts'
import { createHelpDialog } from './tooltip.ts'
import { createBoardView } from './board.ts'
import { createSession } from './session.ts'
import type { GameState, Session } from './session.ts'
import { createConfigPanel } from './configPanel.ts'
import { createSessionPanel } from './sessionPanel.ts'
import { checkConnection, createEndpointBot } from './endpoint.ts'
import type { CheckResult } from './endpoint.ts'

const helpDialog = document.getElementById(
    'template-help'
) as HTMLDialogElement | null

if (helpDialog) {
    createHelpDialog(helpDialog)
}

const tabConfigEl = document.getElementById(
    'tab-config'
) as HTMLInputElement | null
const tabSessionEl = document.getElementById(
    'tab-session'
) as HTMLInputElement | null

const boardEl = document.getElementById('chessboard')
const configPanelEl = document.getElementById('panel-config')
const sessionPanelEl = document.getElementById('panel-session')

if (boardEl && configPanelEl && sessionPanelEl) {
    const focusSession = () => {
        if (tabConfigEl && tabSessionEl) {
            tabConfigEl.checked = false
            tabSessionEl.checked = true
        }
    }

    const focusConfig = () => {
        if (tabConfigEl && tabSessionEl) {
            tabConfigEl.checked = true
            tabSessionEl.checked = false
        }
    }

    // each tab owns its own DOM; main only wires the actions and forwards state
    let session: Session
    const sessionPanel = createSessionPanel(sessionPanelEl, {
        onNewGame: () => void startValidatedGame(),
        onEndGame: () => {
            // resign if abort unavailable
            session.abort()
            session.resign()
        },
        onOfferDraw: () => session.offerDraw(),
        onAnswerDraw: (accept) => session.answerDrawOffer(accept),
        onRegenerate: () => session.regenerate(),
        onCancel: () => session.cancelTurn(),
        onReview: (ply) => session.showPly(ply),
    })

    const configPanel = createConfigPanel(configPanelEl, {
        onStart: () => void startValidatedGame(),
    })

    // the random bot stands in for the endpoint: the sidebar toggle picks
    // which one answers, decided per turn so it can be flipped mid-game
    const endpointBot = createEndpointBot(() => configPanel.readConfig())
    const boardView = createBoardView(boardEl)

    /** the last state the session reported, so a failed check can restore it */
    let gameState: GameState = {
        inProgress: false,
        over: false,
        thinking: false,
        canRegenerate: false,
        playerMoved: false,
    }

    /** each tab draws its own controls; main just forwards the state */
    const renderGameState = (state: GameState) => {
        gameState = state
        configPanel.renderState(state)
        sessionPanel.renderState(state)
    }

    session = createSession(
        boardView,
        switchableBot(() =>
            configPanel.isRandomBot() ? randomBot : endpointBot
        ),
        {
            onStateChange: renderGameState,
            onHistory: sessionPanel.renderHistory,
            onStatus: sessionPanel.renderStatus,
            onDrawOffer: sessionPanel.renderDrawOffer,
        }
    )

    /**
     * Start Game and New Game both go through the connection check, so a bad
     * endpoint, key or model is pointed at now instead of failing on the move.
     * The random bot talks to nobody, so it skips the check.
     */
    const startValidatedGame = async () => {
        const fen = configPanel.readFen()
        const side = configPanel.chosenSide()
        configPanel.resetCheck()
        if (configPanel.isRandomBot()) {
            focusSession()
            session.startGame(side, fen)
            return
        }
        configPanel.renderChecking()
        sessionPanel.renderChecking()
        let result: CheckResult
        try {
            result = await checkConnection(configPanel.readConfig())
        } catch (error) {
            result = {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
            }
        }
        configPanel.showCheckResult(result)
        if (!result.ok) {
            focusConfig()
            // no game started, so hand the controls back as they were
            renderGameState(gameState)
            return
        }
        focusSession()
        session.startGame(side, fen)
    }
}
