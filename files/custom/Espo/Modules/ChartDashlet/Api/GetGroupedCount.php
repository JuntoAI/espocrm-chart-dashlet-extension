<?php
namespace Espo\Modules\ChartDashlet\Api;

use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Acl;
use Espo\Core\Select\SelectBuilderFactory;
use Espo\Core\Utils\Metadata;
use Espo\ORM\EntityManager;
use Espo\ORM\Query\Part\Expression;
use Espo\ORM\Query\Part\Order;

class GetGroupedCount implements Action
{
    public function __construct(
        private Acl $acl,
        private Metadata $metadata,
        private SelectBuilderFactory $selectBuilderFactory,
        private EntityManager $entityManager,
    ) {}

    public function process(Request $request): Response
    {
        $entityType = $request->getQueryParam('entityType');
        $groupByField = $request->getQueryParam('groupByField');

        // 1. Validate required params
        if (!$entityType || !$groupByField) {
            throw new BadRequest("Parameters 'entityType' and 'groupByField' are required.");
        }

        // 2. Validate entityType exists in metadata
        if (!$this->metadata->get(['entityDefs', $entityType])) {
            throw new BadRequest("Entity type '{$entityType}' does not exist.");
        }

        // 3. Check ACL read access on entity type
        if (!$this->acl->checkScope($entityType, 'read')) {
            throw new Forbidden("No read access to '{$entityType}'.");
        }

        // 4. Validate groupByField is an enum or link field on the entity
        $fieldType = $this->metadata->get(['entityDefs', $entityType, 'fields', $groupByField, 'type']);

        if ($fieldType === 'enum') {
            return $this->processEnumField($entityType, $groupByField);
        }

        if ($fieldType === 'link') {
            return $this->processLinkField($entityType, $groupByField);
        }

        throw new BadRequest("Field '{$groupByField}' must be enum or link type on '{$entityType}'.");
    }

    private function processEnumField(string $entityType, string $groupByField): Response
    {
        $query = $this->selectBuilderFactory
            ->create()
            ->from($entityType)
            ->withStrictAccessControl()
            ->buildQueryBuilder()
            ->select([
                $groupByField,
                [Expression::create("COUNT:(id)"), 'count'],
            ])
            ->group($groupByField)
            ->order($groupByField, Order::ASC)
            ->build();

        $sth = $this->entityManager->getQueryExecutor()->execute($query);
        $rows = $sth->fetchAll(\PDO::FETCH_ASSOC);

        $result = [];
        foreach ($rows as $row) {
            $value = $row[$groupByField] ?? '';
            $count = (int) $row['count'];
            $result[] = [
                'value' => $value,
                'count' => $count,
            ];
        }

        return ResponseComposer::json($result);
    }

    private function processLinkField(string $entityType, string $groupByField): Response
    {
        $idField = $groupByField . 'Id';

        $relatedEntityType = $this->metadata->get(
            ['entityDefs', $entityType, 'links', $groupByField, 'entity']
        );

        $query = $this->selectBuilderFactory
            ->create()
            ->from($entityType)
            ->withStrictAccessControl()
            ->buildQueryBuilder()
            ->select([
                [$idField, 'value'],
                [Expression::create("COUNT:(id)"), 'count'],
            ])
            ->leftJoin($groupByField)
            ->group($idField)
            ->order($idField, Order::ASC)
            ->build();

        $sth = $this->entityManager->getQueryExecutor()->execute($query);
        $rows = $sth->fetchAll(\PDO::FETCH_ASSOC);

        $result = [];
        foreach ($rows as $row) {
            $id = $row['value'] ?? '';
            $label = '';

            if ($id && $relatedEntityType) {
                $relatedEntity = $this->entityManager->getEntityById($relatedEntityType, $id);
                if ($relatedEntity) {
                    $label = $relatedEntity->get('name') ?? '';
                }
            }

            $result[] = [
                'value' => $id,
                'label' => $label,
                'count' => (int) $row['count'],
            ];
        }

        return ResponseComposer::json($result);
    }
}
