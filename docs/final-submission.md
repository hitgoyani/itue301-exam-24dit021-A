# Final submission automation

Local `main` tracks `origin/main` at the public repository. The verified source checkpoint is `dbb5b414aa82fff3a8789031ea2ceb6887324816`. Git Credential Manager authenticated the push. Anonymous remote and source-file checks passed. The final README, PDF and evidence are reserved for the coordinated final submission.

`docs/final-submission.ps1` defaults to preflight. It checks the project paths, manifests, lockfiles, screenshots, secret patterns and PDF, and preserves the existing Git index. The audit uses Git, Node.js, the Windows OCR component, Poppler (`pdfinfo`, `pdftoppm`) and Python with PyMuPDF. It checks both the extracted PDF text and rendered pages. OCR is a supplementary check for images and should be paired with visual inspection of evidence frames.

Run with `-Publish -AntigravityReady` only after Antigravity confirms that the frontend, README and report are ready. The script stages only the named submission paths, checks the actual staged content, commits and pushes without force. An anonymous ref read and HTTP check verify public access and an exact match between the remote `main` and local final SHA. The script returns the repository URL and full commit SHA. Form submission is outside this script.
