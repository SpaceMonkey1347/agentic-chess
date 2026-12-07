/**
 * The ? buttons open a help overlay. Kept brief: what the template is for, the
 * placeholders that get filled in, and the reply lines the parser reads.
 */
const templateHelp = {
    move: {
        title: 'Move Template',
        body:
            "<p>The prompt sent on the AI's turn, before each of its moves.</p>" +
            '<p>Placeholders are filled in before sending: <code>[FEN]</code>, ' +
            '<code>[PGN]</code>, <code>[asciiBoard]</code>, <code>[moveHistory]</code>, ' +
            '<code>[lastMove]</code>, <code>[legalMoves]</code>, ' +
            '<code>[playerColor]</code>, <code>[aiColor]</code>.</p>' +
            '<p>Keep the reply-format lines — <code>MOVE:</code>, plus ' +
            '<code>OFFER DRAW:</code> and <code>RESIGN:</code> while their ' +
            "toggles are on. The AI's reply is read from them.</p>",
    },
    draw: {
        title: 'Draw Template',
        body:
            '<p>The prompt sent when your draw offer needs an answer. The AI ' +
            'makes its move and answers the offer in the same reply.</p>' +
            '<p>Same placeholders as the move template.</p>' +
            '<p>Keep the <code>MOVE:</code> and <code>DRAW:</code> reply lines ' +
            '— the reply is read from them.</p>',
    },
    moveTimeout: {
        title: 'Move Timeout',
        body: '<p>Time (in seconds) to wait for ai to respond with a move.</p>',
    },
    playFromFEN: {
        title: 'Play From FEN',
        body:
            '<p>Start from position. Paste in a position string in ' +
            '<a href="https://en.wikipedia.org/wiki/Forsyth%E2%80%93Edwards_Notation">' +
            'Forsyth–Edwards Notation</a> (FEN).</p>',
    },
} as const

export function createHelpDialog(helpDialog: HTMLDialogElement) {
    const helpTitle = document.getElementById('template-help-title')
    const helpBody = helpDialog?.querySelector('.help-overlay-body')

    document
        .querySelectorAll<HTMLButtonElement>('.icon-btn--info')
        .forEach((button) => {
            button.addEventListener('click', () => {
                const help =
                    templateHelp[
                        button.dataset.help as keyof typeof templateHelp
                    ]
                if (!help || !helpDialog) {
                    return
                }
                if (helpTitle) {
                    helpTitle.textContent = help.title
                }
                if (helpBody) {
                    helpBody.innerHTML = help.body
                }
                helpDialog.showModal()
            })
        })

    helpDialog
        ?.querySelector('.help-overlay-close')
        ?.addEventListener('click', () => helpDialog.close())

    // clicking the backdrop (the dialog element itself) closes it
    helpDialog?.addEventListener('click', (event) => {
        if (event.target === helpDialog) {
            helpDialog.close()
        }
    })
}
