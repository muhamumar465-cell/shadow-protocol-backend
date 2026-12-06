import { asc, desc } from "drizzle-orm";

export const publicUserFields = [
    "user_id",
    "username",
    "level",
    "credits",
    "ability_points",
    "equipped_suit_id",
    "equipped_title_id",
    "achievements",
    "gadgets"
];

export const userSummarySortFields = [
    "credits",
    "gadgets",
    "level",
    "achievements"
];

export const getSortOrder = (column, order) => {
    if (order === "desc") {
        return desc(column);
    } else {
        return asc(column);
    }
};
