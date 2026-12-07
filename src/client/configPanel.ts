import { buildMovePrompt, defaultDrawOfferPrompt } from './prompt.ts'
import type { Side } from './game.ts'
import type { CheckResult, ConfigField, EndpointConfig } from './endpoint.ts'
import type { GameState } from './session.ts'

export interface ConfigPanelActions {
    /** the player hit Start Game */
    onStart(): void
}

export interface ConfigPanel {
    /** the endpoint settings as entered, with the timeout in ms */
    readConfig(): EndpointConfig
    /** the FEN to start from, or '' for the standard start */
    readFen(): string
    /** the side the player picked, resolving "random" */
    chosenSide(): Side
    /** true when the random bot stands in for the endpoint */
    isRandomBot(): boolean
    /** clear the field highlights and the result box, before a check */
    resetCheck(): void
    /** show the connection check outcome, marking the blamed field */
    showCheckResult(result: CheckResult): void
    /** the Start button reflects the game state */
    renderState(state: GameState): void
    /** the Start button shows the connection check is running */
    renderChecking(): void
}

/**
 * The config tab: endpoint, key, model, timeout, the two template editors and
 * the side choice. Owns everything inside #panel-config; main only wires
 * onStart and forwards the game state.
 */
export function createConfigPanel(
    root: HTMLElement,
    actions: ConfigPanelActions
): ConfigPanel {
    const endpointEl = root.querySelector<HTMLInputElement>('#api-endpoint')
    const apiKeyEl = root.querySelector<HTMLInputElement>('#api-key')
    const apiKeyToggleEl = root.querySelector<HTMLInputElement>(
        '#api-key-visibility-toggle'
    )
    const modelEl = root.querySelector<HTMLInputElement>('#ai-model')
    const moveTimeoutEl = root.querySelector<HTMLInputElement>('#move-timeout')
    const moveTemplateEl =
        root.querySelector<HTMLTextAreaElement>('#move-prompt-block')
    const drawTemplateEl =
        root.querySelector<HTMLTextAreaElement>('#draw-prompt-block')
    const allowDrawOfferEl = root.querySelector<HTMLInputElement>(
        '#allow-draw-offer-toggle'
    )
    const allowResignEl = root.querySelector<HTMLInputElement>(
        '#allow-resign-toggle'
    )
    const randomBotEl = root.querySelector<HTMLInputElement>('#play-random-bot')
    const connectionResultEl =
        root.querySelector<HTMLElement>('#connection-result')
    const startButton = root.querySelector<HTMLButtonElement>('#start-game')
    const fenEl = root.querySelector<HTMLInputElement>('#fen-input')

    // the api-key visibility eye
    apiKeyToggleEl?.addEventListener('change', () => {
        const revealed = apiKeyToggleEl.checked
        if (apiKeyEl) {
            apiKeyEl.type = revealed ? 'text' : 'password'
        }
        apiKeyToggleEl.setAttribute(
            'aria-label',
            revealed ? 'Hide API key' : 'Show API key'
        )
    })

    /**
     * The two toggles pick the move template variant: plain, draw, resign or
     * both. Toggling one reloads the textarea, so a hand-edited template gives
     * way to the variant the switches describe.
     */
    const refreshMoveTemplate = () => {
        if (moveTemplateEl) {
            moveTemplateEl.value = buildMovePrompt({
                offerDraw: allowDrawOfferEl?.checked ?? false,
                resign: allowResignEl?.checked ?? false,
            })
        }
    }

    refreshMoveTemplate()
    if (drawTemplateEl) {
        drawTemplateEl.value = defaultDrawOfferPrompt
    }

    allowDrawOfferEl?.addEventListener('change', refreshMoveTemplate)
    allowResignEl?.addEventListener('change', refreshMoveTemplate)
    root.querySelector('#reset-move-template')?.addEventListener(
        'click',
        refreshMoveTemplate
    )
    root.querySelector('#reset-draw-template')?.addEventListener(
        'click',
        () => {
            if (drawTemplateEl) {
                drawTemplateEl.value = defaultDrawOfferPrompt
            }
        }
    )

    startButton?.addEventListener('click', actions.onStart)

    /** the inputs the connection check can point at, keyed by the field it names */
    const fieldElements: Record<ConfigField, HTMLElement | null> = {
        endpoint: endpointEl,
        apiKey: apiKeyEl,
        model: modelEl,
    }

    const fieldLabels: Record<ConfigField, string> = {
        endpoint: 'API Endpoint',
        apiKey: 'API Key',
        model: 'Model Name',
    }

    /** replace the connection result box; an empty box hides itself via CSS */
    const showConnectionResult = (
        kind: 'ok' | 'error',
        title: string,
        detail?: string,
        raw?: string
    ) => {
        if (!connectionResultEl) {
            return
        }
        connectionResultEl.className = `connection-result connection-result--${kind}`
        const dot = document.createElement('span')
        dot.className = 'connection-dot'
        const text = document.createElement('div')
        text.className = 'connection-text'
        const heading = document.createElement('strong')
        heading.textContent = title
        text.append(heading)
        if (detail) {
            const line = document.createElement('span')
            line.className = 'connection-detail'
            line.textContent = detail
            text.append(line)
        }
        if (raw) {
            const line = document.createElement('div')
            line.className = 'connection-error'
            line.textContent = raw
            text.append(line)
        }
        connectionResultEl.replaceChildren(dot, text)
    }

    const clearConnectionResult = () => {
        if (connectionResultEl) {
            connectionResultEl.className = 'connection-result'
            connectionResultEl.replaceChildren()
        }
    }

    const clearFieldErrors = () => {
        for (const el of Object.values(fieldElements)) {
            el?.classList.remove('field-invalid')
        }
    }

    /** clear the highlight everywhere, then mark the field the check blamed */
    const markFieldInvalid = (field?: ConfigField) => {
        clearFieldErrors()
        if (field) {
            fieldElements[field]?.classList.add('field-invalid')
        }
    }

    const readConfig = (): EndpointConfig => {
        const timeout = moveTimeoutEl?.valueAsNumber ?? Number.NaN
        const moveTimeout =
            Number.isFinite(timeout) && timeout > 0 ? timeout * 1000 : 300_000
        return {
            endpoint: endpointEl?.value || '',
            apiKey: apiKeyEl?.value || '',
            model: modelEl?.value || '',
            prompt: moveTemplateEl?.value || '',
            drawPrompt: drawTemplateEl?.value || '',
            moveTimeout,
        }
    }

    const readFen = () => fenEl?.value || ''

    /** the side picked in the sidebar; only takes effect when a game starts */
    const chosenSide = (): Side => {
        const picked = root.querySelector<HTMLInputElement>(
            'input[name="player-side"]:checked'
        )
        if (picked?.value === 'random') {
            return Math.random() < 0.5 ? 'white' : 'black'
        }
        return picked?.value === 'black' ? 'black' : 'white'
    }

    const isRandomBot = () => randomBotEl?.checked ?? false

    const resetCheck = () => {
        clearFieldErrors()
        clearConnectionResult()
    }

    const showCheckResult = (result: CheckResult) => {
        if (result.ok) {
            showConnectionResult('ok', 'Connected', 'The endpoint answered.')
            return
        }
        markFieldInvalid(result.field)
        showConnectionResult(
            'error',
            result.field
                ? `${fieldLabels[result.field]} looks wrong`
                : 'Connection failed',
            result.field
                ? 'Fix this field and try again.'
                : 'Check the settings and try again.',
            result.error
        )
    }

    const renderState = (state: GameState) => {
        if (!startButton) {
            return
        }
        const running = state.inProgress && !state.over
        startButton.disabled = running
        startButton.textContent = running ? 'Game in progress' : 'Start Game'
    }

    const renderChecking = () => {
        if (startButton) {
            startButton.disabled = true
            startButton.textContent = 'Checking…'
        }
    }

    return {
        readConfig,
        readFen,
        chosenSide,
        isRandomBot,
        resetCheck,
        showCheckResult,
        renderState,
        renderChecking,
    }
}
