import { CollectionRow } from '@Model/CollectionModel';
import { toIso } from '@View/Format';

export class CollectionView {
    static render(row: CollectionRow) {
        return {
            year: row.year,
            beatmap_count: row.beatmap_count,
            beatmapset_count: row.beatmapset_count,
            updated_at: toIso(row.updated_at),
            osdb_url: `/api/collection/${row.year}/osdb`,
            db_url: `/api/collection/${row.year}/db`,
        };
    }
}

export type CollectionJson = ReturnType<typeof CollectionView.render>;