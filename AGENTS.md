# Working in this repository

Read the root README for the repository map, then read the README closest to the files you will change. Use checked-in code, schemas, tests, and approved playbooks as evidence. Identify assumptions and gaps explicitly. Ask for clarification when missing information would change an interface, a business rule, or an external action.

- Keep prompts and agent definitions under `ai/agents/` and reusable AI integration code under `ai/utilities/`. Keep workflow orchestration under `automation/`. When a workflow invokes an agent, link to its definition and document the input and output contract.
- Check existing interfaces and dependencies before introducing new ones. Treat placeholders as pending work. Report checks you actually ran and any checks blocked by missing code, services, or access.
- Use synthetic examples and fixtures. Keep credentials, customer records, editing assets, and production database contents outside Git.
- Get explicit authorization before sending customer communications, activating live automations, deploying, or running operations against a production database.
