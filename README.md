# Editheraphy Production

This repository organizes the Editheraphy Production website and the versioned materials used to run the business. [Visit the live website](https://editheraphy.thebraincord.com/).

## Where to work

| Area | What belongs here |
| --- | --- |
| [Website](website/) | Website source, assets, and app-specific tests. The export has been reviewed. See the [migration plan](website/MIGRATION.md). |
| [Editing teams](operations/editing-teams/) | Assignment, editing, review, and delivery procedures and templates. |
| [Customers](operations/customers/) | Intake, handoff, revision, and support procedures and templates. |
| [Sales](operations/sales/) | Lead qualification, proposal, and follow-up playbooks and templates. |
| [Automation workflows](automation/workflows/) | Trigger-driven business workflows and integration definitions. |
| [Automation pipelines](automation/pipelines/) | Repeatable processing stages and their configuration. |
| [AI agents](ai/agents/) | Agent prompts, permitted tools, expected inputs and outputs, and evaluation cases. |
| [AI utilities](ai/utilities/) | Reusable AI integration code and utilities, including development tools for the website. |
| [Database](database/) | Schema, migrations, and synthetic fixtures. |
| [Cross-component tests](tests/) | Integration tests and fixtures for behavior that spans multiple areas. |

## Contributing

1. Start from `main` and create a branch for one change. Read [AGENTS.md](AGENTS.md) and the README for the area you’re changing.
2. For a change spanning areas, identify which area owns each definition and link to it from the other areas. Update affected instructions and tests together.
3. Open a pull request describing what changed, how you checked it, and any unresolved decisions.

For development and testing, use the commands documented by the component you change. The repository currently contains documentation and placeholders. Runtime, build, database, and test commands will be documented when the corresponding components arrive.

For sales and operations, use this repository for reusable playbooks and templates. Keep customer records, contact lists, contracts, editing footage, and production data in their approved systems. Use synthetic examples in Git.
