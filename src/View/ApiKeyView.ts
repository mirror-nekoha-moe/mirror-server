import { ApiKeyRow } from '@Model/ApiKeyModel';

export class ApiKeyView {
    static render(row: ApiKeyRow) {
        return {
            id: row.id,
            name: row.name,
            key: row.api_key,
        };
    }
}