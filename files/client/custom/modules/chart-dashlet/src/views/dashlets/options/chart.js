define(
    'chart-dashlet:views/dashlets/options/chart',
    ['views/dashlets/options/base'],
    (BaseOptionsView) => {

    return class extends BaseOptionsView {

        setup() {
            super.setup();

            this.listenTo(this.model, 'change:entityType', (model) => {
                this.populateGroupByField(model.get('entityType'));
                model.set('groupByField', null);
            });
        }

        afterRender() {
            super.afterRender();

            this.populateEntityTypeOptions();

            const entityType = this.model.get('entityType');

            if (entityType) {
                this.populateGroupByField(entityType);
            }
        }

        populateEntityTypeOptions() {
            const scopes = this.getMetadata().get('scopes') || {};

            const entityTypeList = Object.keys(scopes)
                .filter(scope => {
                    const defs = scopes[scope] || {};

                    if (!defs.entity || !defs.object) {
                        return false;
                    }

                    if (defs.disabled) {
                        return false;
                    }

                    if (!this.getAcl().checkScope(scope, 'read')) {
                        return false;
                    }

                    return true;
                })
                .sort((a, b) => {
                    return this.translate(a, 'scopeNames')
                        .localeCompare(this.translate(b, 'scopeNames'));
                });

            const translatedOptions = {};

            entityTypeList.forEach(option => {
                translatedOptions[option] = this.translate(option, 'scopeNames');
            });

            const fieldView = this.getFieldView('entityType');

            if (fieldView) {
                fieldView.setOptionList(entityTypeList);
                fieldView.setTranslatedOptions(translatedOptions);
                fieldView.reRender();
            }
        }

        populateGroupByField(entityType) {
            if (!entityType) {
                this.setGroupByFieldOptions([]);
                return;
            }

            const fieldDefs = this.getMetadata()
                .get(['entityDefs', entityType, 'fields']) || {};

            const enumFields = [];

            for (const [fieldName, def] of Object.entries(fieldDefs)) {
                if (def.type === 'enum' && !def.disabled && !def.utility) {
                    enumFields.push(fieldName);
                }
            }

            this.setGroupByFieldOptions(enumFields);

            if (enumFields.length === 0) {
                const msg = this.translate('noEnumFields', 'messages', 'ChartDashlet');

                Espo.Ui.warning(msg);
            }
        }

        setGroupByFieldOptions(options) {
            const fieldView = this.getFieldView('groupByField');

            if (fieldView) {
                fieldView.setOptionList(options);
                fieldView.reRender();
            }
        }
    };
});
