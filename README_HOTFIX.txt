Alpha.4.2.6.1 Bridge orphan-run recovery hotfix

Purpose:
- On Local Alpha startup, mark queued/running analysis runs left by a previous process as failed/orphaned.
- This lets ChatGPT Bridge import proceed after restarting the app instead of being blocked forever by stale RUNNING state.
- A genuinely active run in the current process is still protected by the existing bridge guard.

Install:
1. Close the Local Alpha launcher/server.
2. Copy the CONTENTS of this overlay into the existing Alpha folder containing START_LOCAL_ALPHA.cmd.
3. Replace existing files.
4. Start START_LOCAL_ALPHA.cmd again.
5. Import the previously generated ChatGPT Bridge result JSON.
