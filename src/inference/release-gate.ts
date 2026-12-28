// No provider currently has a verified independent expiration and billing guard.
// Do not replace this with an operator-supplied boolean: require a provider-specific
// implementation that checks actual remote configuration before any paid request.
export function assertPaidProviderReady(provider:string):never{
 throw Error("Paid inference disabled: independent expiration and billing safeguards are not verified for "+provider);
}
