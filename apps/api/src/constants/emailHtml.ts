export const html = (url: string, verification = false): string => {
    if (!verification) {
        return `
                <h1>You have requested a password reset</h1>
                <p>Use the secure form to choose a new password:
                    <a href="${url}" clicktracking=off>Reset password</a>
                </p>
                
            `;
    }
    return `
            <h1>Thank you for registering to crew finder</h1>
            <p>Please click the following <a href="${url}" clicktracking=off>link</a>
                to confirm your email address.
            </p>
            <footer> Crew Finder Team </footer>
        `;
}
