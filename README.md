# espocrm-chart-dashlet-extension

Configurable pie and bar chart dashlets for EspoCRM home dashboard. Group any entity by any enum field.

## Prerequisites

- EspoCRM >= 9.0.0
- PHP >= 8.1

## Installation

### Build from source

```bash
./build.sh
```

Upload the generated `chart-dashlet-extension.zip` via **Administration > Extensions** in your EspoCRM instance.

### Manual install

1. Download the `.zip` from [Releases](https://github.com/JuntoAI/espocrm-chart-dashlet-extension/releases)
2. In EspoCRM, go to **Administration > Extensions**
3. Click **Install**, upload the `.zip`, confirm

## Configuration

Add chart dashlets to your home dashboard via the dashboard customization menu. Each dashlet can be configured with:

- **Entity Type** — select which entity to chart
- **Group By Field** — choose any enum field to group records by
- **Chart Type** — pie or bar chart

## Usage

Once installed, the dashlets query your CRM data in real time and render interactive Chart.js pie or bar charts, giving you a visual breakdown of records grouped by any enum field.

## Testing

```bash
npm install
npm test
```

## Related Repositories

| Repository | Description | Link |
|---|---|---|
| espocrm-reporting-extension | Full-page reporting dashboard with interactive charts | [GitHub](https://github.com/JuntoAI/espocrm-reporting-extension) |
| espocrm-ai-assistant-extension | AI-powered CRM assistant with natural language interface | [GitHub](https://github.com/JuntoAI/espocrm-ai-assistant-extension) |
| espocrm-ai-backend | AI backend service bridging Gemini and MCP tools | [GitHub](https://github.com/JuntoAI/espocrm-ai-backend) |
| espocrm-mcp-server | MCP server for EspoCRM with 47 CRM tools | [GitHub](https://github.com/JuntoAI/espocrm-mcp-server) |
| espocrm-gcp-terraform | Terraform modules for deploying EspoCRM on GCP | [GitHub](https://github.com/JuntoAI/espocrm-gcp-terraform) |

## License

MIT
