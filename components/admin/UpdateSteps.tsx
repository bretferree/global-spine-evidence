/** The two GitHub steps for a yearly update, shown when the Start button is not set up or did not work. */
export function UpdateSteps({ actionsUrl, repo, intro }: { actionsUrl: string; repo: string; intro: string }) {
  return (
    <div className="note" data-testid="update-steps">
      <p>{intro}</p>
      <ol className="numbered">
        <li>
          Open the{" "}
          <a href={actionsUrl} target="_blank" rel="noopener noreferrer">
            yearly update page on GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          for {repo}. If a run started in the last few minutes is listed there, wait for it instead of starting another.
        </li>
        <li>Press Run workflow, choose stage_only, keep the starting year 2019, then press the green Run workflow button.</li>
      </ol>
      <p style={{ marginBottom: 0 }}>When it finishes, come back here to compare and publish.</p>
    </div>
  );
}
