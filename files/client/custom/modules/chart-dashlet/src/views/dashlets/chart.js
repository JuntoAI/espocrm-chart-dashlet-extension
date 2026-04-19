define(
    'chart-dashlet:views/dashlets/chart',
    ['views/dashlets/abstract/base', 'chart-dashlet-chart-js'],
    (BaseView, Chart) => {

    return class extends BaseView {

        name = 'Chart'

        templateContent = `
            <div class="chart-subtitle" style="text-align:center; color:#999; font-size:13px; margin-bottom:5px;">
                {{subtitle}}
            </div>
            <div class="chart-container" style="position:relative; width:100%; height:100%;">
                <canvas class="chart-canvas"></canvas>
            </div>
            <div class="chart-loading" style="display:none;">{{translate 'Loading...'}}</div>
            <div class="chart-error" style="display:none;"></div>
        `

        COLOR_PALETTE = [
            '#5B8FF9', '#5AD8A6', '#F6BD16', '#E86452',
            '#6DC8EC', '#945FB9', '#FF9845', '#1E9493',
            '#FF99C3', '#7B7B7B', '#6395F9', '#62DAAB',
        ]

        setup() {
            super.setup();
            this.chartInstance = null;
            this.refreshIntervalId = null;
            this.chartRawValues = [];
        }

        data() {
            const entityType = this.getOption('entityType');
            const groupByField = this.getOption('groupByField');

            let subtitle = '';

            if (entityType && groupByField) {
                const entityLabel = this.translate(entityType, 'scopeNamesPlural');
                const fieldLabel = this.translate(groupByField, 'fields', entityType);

                subtitle = entityLabel + ' grouped by ' + fieldLabel;
            }

            return {
                subtitle: subtitle,
            };
        }

        afterRender() {
            this.showLoading();
            this.fetchData();

            const interval = this.getOption('autorefreshInterval');

            if (interval && interval > 0) {
                this.refreshIntervalId = setInterval(
                    () => this.fetchData(),
                    interval * 60 * 1000
                );
            }
        }

        fetchData() {
            const entityType = this.getOption('entityType');
            const groupByField = this.getOption('groupByField');

            if (!entityType || !groupByField) {
                this.showError(
                    this.translate('chartDashletNotConfigured', 'messages', 'ChartDashlet')
                );
                return;
            }

            Espo.Ajax.getRequest('ChartDashlet/groupedCount', {
                entityType: entityType,
                groupByField: groupByField,
            }).then(data => {
                this.hideLoading();
                this.renderChart(data);
            }).catch(() => {
                this.hideLoading();
                this.showError(
                    this.translate('chartDashletLoadError', 'messages', 'ChartDashlet')
                );
            });
        }

        renderChart(data) {
            if (this.chartInstance) {
                this.chartInstance.destroy();
                this.chartInstance = null;
            }

            const entityType = this.getOption('entityType');
            const groupByField = this.getOption('groupByField');
            const chartType = this.getOption('chartType') || 'pie';

            this.chartRawValues = data.map(item => item.value);

            const labels = data.map(item => {
                if (!item.value && item.value !== 0) {
                    return this.translate('Empty', 'labels', 'ChartDashlet');
                }

                return this.getLanguage()
                    .translateOption(item.value, groupByField, entityType);
            });

            const counts = data.map(item => item.count);
            const colors = data.map(
                (_, i) => this.COLOR_PALETTE[i % this.COLOR_PALETTE.length]
            );

            const canvas = this.$el.find('.chart-canvas').get(0);

            if (!canvas) {
                return;
            }

            const ctx = canvas.getContext('2d');

            this.chartInstance = new Chart(ctx, {
                type: chartType,
                data: {
                    labels: labels,
                    datasets: [{
                        label: this.translate(entityType, 'scopeNamesPlural') +
                            ' by ' +
                            this.translate(groupByField, 'fields', entityType),
                        data: counts,
                        backgroundColor: colors,
                        borderColor: chartType === 'bar' ? colors : '#fff',
                        borderWidth: chartType === 'bar' ? 0 : 2,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    onClick: (event, elements) => {
                        this.onChartClick(event, elements);
                    },
                    onHover: (event, elements) => {
                        const target = event.native ? event.native.target : event.target;

                        if (target) {
                            target.style.cursor = elements.length ? 'pointer' : 'default';
                        }
                    },
                    plugins: {
                        legend: {
                            display: chartType === 'pie',
                            position: 'bottom',
                        },
                        tooltip: {
                            callbacks: {
                                label: (context) => {
                                    const label = context.label || '';
                                    const value =
                                        context.parsed.y ?? context.parsed ?? 0;

                                    return `${label}: ${value}`;
                                },
                            },
                        },
                    },
                },
            });
        }

        onChartClick(event, elements) {
            if (!elements || !elements.length) {
                return;
            }

            const index = elements[0].index;
            const rawValue = this.chartRawValues[index];
            const entityType = this.getOption('entityType');
            const groupByField = this.getOption('groupByField');

            if (!entityType || !groupByField) {
                return;
            }

            const advanced = {};

            if (!rawValue && rawValue !== 0) {
                advanced[groupByField] = {
                    type: 'isEmpty',
                    value: null,
                };
            } else {
                advanced[groupByField] = {
                    type: 'equals',
                    value: rawValue,
                };
            }

            const searchData = {
                textFilter: '',
                primary: 'all',
                advanced: advanced,
            };

            this.getPreferences().set('list-search-' + entityType, searchData);

            this.getPreferences().save().then(() => {
                this.getRouter().navigate('#' + entityType, {trigger: true});
            });
        }

        showLoading() {
            this.$el.find('.chart-container').hide();
            this.$el.find('.chart-error').hide();
            this.$el.find('.chart-loading').show();
        }

        hideLoading() {
            this.$el.find('.chart-loading').hide();
            this.$el.find('.chart-container').show();
        }

        showError(message) {
            this.$el.find('.chart-loading').hide();
            this.$el.find('.chart-container').hide();
            this.$el.find('.chart-error').html(message).show();
        }

        onRemove() {
            if (this.chartInstance) {
                this.chartInstance.destroy();
                this.chartInstance = null;
            }

            if (this.refreshIntervalId) {
                clearInterval(this.refreshIntervalId);
                this.refreshIntervalId = null;
            }

            super.onRemove();
        }
    };
});
