export type APIInsertError = {
    message: string;
    errors: Record<string, string[]>;
};

export function isAPIInsertError(error: unknown): error is APIInsertError {
    return (
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        "errors" in error
    );
}
