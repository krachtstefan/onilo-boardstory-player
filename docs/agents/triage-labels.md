# Ticket triage

Use one triage label per implementation ticket.

| Label | Meaning |
| --- | --- |
| `needs-triage` | New work awaiting initial evaluation. |
| `needs-info` | Decisions remain open. Record the question and who can answer it in an issue comment. |
| `ready-for-agent` | An agent can implement the ticket without further decisions. |
| `ready-for-human` | The scope is clear and a person needs to implement it. |
| `wontfix` | The team decided against the work. Explain why and close the issue. |

Start planned tickets at `needs-info`. Run `/grill-with-docs` with the maintainer for each ticket and capture the decisions in its acceptance criteria. Keep `needs-info` while waiting for external clarification.

If the ticket includes design, create visual concepts in Paraframe through its MCP server during planning. Agree on one with the maintainer, then finalize the acceptance criteria.

Once the scope is settled, replace `needs-info` with the appropriate ready label.

Before autonomous implementation, require both `ready-for-agent` and zero open [GitHub blockers](issue-tracker.md).
