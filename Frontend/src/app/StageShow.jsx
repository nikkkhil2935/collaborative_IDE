// Faux product UI built with the stageshow skill: one believable screen,
// one thing happening, nothing that the real product already shows.

const CODE_LINES = 6

export default function StageShow() {
  return (
    <div className="cc-stage" aria-hidden="true">
      <div className="cc-stage-window">
        <div className="cc-stage-bar">
          <span className="cc-stage-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="cc-stage-tab">app.js</span>
        </div>

        <div className="cc-stage-body">
          <div className="cc-stage-gutter">
            {Array.from({ length: CODE_LINES }, (_, index) => (
              <span key={index}>{index + 1}</span>
            ))}
          </div>

          <div className="cc-stage-code">
            <div>
              <span className="cc-tok-key">function</span> <span className="cc-tok-fn">ship</span>
              (idea) {"{"}
            </div>
            <div className="cc-stage-indent">
              <span className="cc-tok-key">return</span> idea.<span className="cc-tok-fn">toProduct</span>()
            </div>
            <div>{"}"}</div>
            <div className="cc-tok-comment">// one cursor, many hands</div>
            <div>
              <span className="cc-stage-typed">ship(prompt)</span>
              <span className="cc-stage-name">Ada</span>
            </div>
            <div className="cc-tok-comment">// synced across every tab</div>
          </div>
        </div>

        <div className="cc-stage-foot">
          <span className="cc-stage-live" />
          Live document
          <span>4 collaborators</span>
        </div>
      </div>
    </div>
  )
}
