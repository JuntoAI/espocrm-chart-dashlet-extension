# Changelog

All notable changes to the Chart Dashlet Extension are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning follows [Semantic Versioning](https://semver.org/).

## [1.0.7] - 2025-07-15

### Fixed
- Wrap Chart.js UMD to prevent AMD `define()` conflict with EspoCRM module loader

## [1.0.6] - 2025-07-15

### Fixed
- Wrap Chart.js UMD to prevent AMD conflict, bump to v1.0.6

## [1.0.5] - 2025-07-15

### Added
- Click-to-filter: click a chart segment to navigate to filtered list view
- Subtitle support for dashlets
- Version tracking in manifest

## [1.0.0] - 2025-07-15

### Added
- Initial release
- Configurable pie and bar chart dashlets for EspoCRM home dashboard
- Group any entity by any enum field
- Chart.js integration with UMD bundle
- Options panel for entity type, group-by field, and chart type selection
- ACL-filtered GroupedCount API endpoint
- Property-based tests with fast-check
