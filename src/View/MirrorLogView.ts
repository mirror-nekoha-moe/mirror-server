import { MirrorLogRow } from '@Model/MirrorLogModel';

export type MirrorLogJson = ReturnType<typeof MirrorLogView.render>;

export class MirrorLogView {
    static render(row: MirrorLogRow) {
        return {
            id: row.id,
            message: row.message,
            created_at: row.created_at,
        };
    }
}