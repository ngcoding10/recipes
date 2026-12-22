/**
 * The AI feature: writing a new recipe.
 *
 * It needs a Google sign-in. Requests go to the shared backend's Cloud Functions, which hold
 * the prompts and the API key and apply a daily limit per account.
 */
import type { GeneratedRecipe, RecipeRequest, Usage } from './ai-shared';
import { callFunction, firebaseEnabled } from './firebase';

export type { Usage };

export class AiError extends Error {}

function requireSignIn(signedIn: boolean, what: string): void {
  if (!firebaseEnabled) throw new AiError('Sign-in is not set up on this site yet, so new recipes are switched off.');
  if (!signedIn) throw new AiError(`Sign in with Google ${what}.`);
}

/** Write a new recipe (New page). */
export async function generateRecipe(req: RecipeRequest, signedIn: boolean): Promise<{ recipe: GeneratedRecipe; usage: Usage }> {
  requireSignIn(signedIn, 'to generate recipes');
  return callFunction<RecipeRequest, { recipe: GeneratedRecipe; usage: Usage }>('pantryGenerateRecipe', req);
}
