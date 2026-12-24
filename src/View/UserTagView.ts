import { UserTagRow } from '@Model/UserTagModel';

export class UserTagView {
    static render(row: UserTagRow) {
        return {
            id: row.id,
            name: row.name,
            ruleset_id: row.ruleset_id,
            description: row.description,
        };
    }
}

export type UserTagJson = ReturnType<typeof UserTagView.render>;