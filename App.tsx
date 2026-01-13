/**
 * Mobile-first Recipe Discovery App (Expo + React Native)
 *
 * What this file does:
 * - Renders a single-screen mobile UI (works on iOS/Android and Expo Web)
 * - Fetches a random recipe from TheMealDB
 * - Shows loading + error states
 * - Displays a recipe card: name, image, category, ingredients, instructions
 *
 * Important constraints:
 * - Uses ONLY React Native components for UI (View, Text, Pressable, ScrollView, Image, etc.)
 * - No platform-specific native APIs, so it can be exported to web and deployed to Vercel
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

// TheMealDB endpoint for a random recipe (no API key required).
const RANDOM_RECIPE_URL = 'https://www.themealdb.com/api/json/v1/1/random.php';

/**
 * TheMealDB returns a "meal" object with many fields.
 * We keep typing explicit for what we render, and allow additional unknown keys.
 */
type Meal = {
  idMeal: string;
  strMeal: string;
  strCategory: string | null;
  strInstructions: string | null;
  strMealThumb: string | null;
  // Ingredients + measures are strIngredient1..20 and strMeasure1..20
  [key: string]: unknown;
};

type IngredientRow = {
  ingredient: string;
  measure: string;
};

/**
 * Convert TheMealDB "numbered fields" into a clean list of ingredients.
 * Example: strIngredient1="Chicken", strMeasure1="1 lb" -> { ingredient: "Chicken", measure: "1 lb" }
 */
function extractIngredients(meal: Meal): IngredientRow[] {
  const rows: IngredientRow[] = [];

  for (let i = 1; i <= 20; i++) {
    const ingredientRaw = meal[`strIngredient${i}`];
    const measureRaw = meal[`strMeasure${i}`];

    const ingredient = typeof ingredientRaw === 'string' ? ingredientRaw.trim() : '';
    const measure = typeof measureRaw === 'string' ? measureRaw.trim() : '';

    // Skip blank/empty entries (TheMealDB often includes trailing empty keys).
    if (!ingredient) continue;

    rows.push({ ingredient, measure });
  }

  return rows;
}

/**
 * Fetch one random meal from TheMealDB.
 * The response shape is: { meals: [ ... ] }
 */
async function fetchRandomMeal(): Promise<Meal> {
  const res = await fetch(RANDOM_RECIPE_URL);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`);
  }

  const data = (await res.json()) as { meals?: Meal[] | null };
  const meal = data.meals?.[0];

  if (!meal) {
    throw new Error('No recipe returned by API.');
  }

  return meal;
}

export default function App() {
  // Current recipe (null until loaded).
  const [meal, setMeal] = useState<Meal | null>(null);

  // Loading state for the fetch request.
  const [isLoading, setIsLoading] = useState(false);

  // Error message (string shown in UI when something goes wrong).
  const [error, setError] = useState<string | null>(null);

  // Derive ingredients whenever `meal` changes (memoized to avoid recomputing on every render).
  const ingredients = useMemo(() => (meal ? extractIngredients(meal) : []), [meal]);

  /**
   * Loads a new random recipe.
   * Wrapped in useCallback to keep a stable function reference across renders.
   */
  const loadRandomRecipe = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const nextMeal = await fetchRandomMeal();
      setMeal(nextMeal);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch an initial recipe when the app first mounts.
  useEffect(() => {
    loadRandomRecipe();
  }, [loadRandomRecipe]);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* ScrollView keeps the UI usable for long instructions on small screens */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Centered, max-width container for Expo Web while staying full-width on mobile */}
        <View style={styles.container}>
          {/* Header */}
          <Text style={styles.title} accessibilityRole="header">
            Random Recipe
          </Text>
          <Text style={styles.subtitle}>
            Tap the button to discover something new from TheMealDB.
          </Text>

          {/* Primary action */}
          <Pressable
            onPress={loadRandomRecipe}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel="Fetch a new random recipe"
            style={({ pressed }) => [
              styles.button,
              isLoading && styles.buttonDisabled,
              pressed && !isLoading && styles.buttonPressed,
            ]}
          >
            <Text style={styles.buttonText}>{isLoading ? 'Loading…' : 'New Random Recipe'}</Text>
          </Pressable>

          {/* Loading indicator (in addition to button text) */}
          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator />
              <Text style={styles.loadingText}>Fetching recipe…</Text>
            </View>
          ) : null}

          {/* Error state */}
          {error ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Couldn’t load a recipe</Text>
              <Text style={styles.errorBody}>{error}</Text>
              <Text style={styles.errorHint}>Check your connection and try again.</Text>
            </View>
          ) : null}

          {/* Recipe card */}
          {meal ? (
            <View style={styles.card} accessibilityLabel="Recipe card">
              <Text style={styles.recipeName}>{meal.strMeal}</Text>

              {/* Image (kept simple and cross-platform by using the React Native Image component) */}
              {meal.strMealThumb ? (
                <Image
                  source={{ uri: meal.strMealThumb }}
                  style={styles.recipeImage}
                  resizeMode="cover"
                  accessibilityLabel={`${meal.strMeal} image`}
                />
              ) : (
                <View style={styles.imageFallback}>
                  <Text style={styles.imageFallbackText}>No image available</Text>
                </View>
              )}

              {/* Category */}
              {meal.strCategory ? (
                <Text style={styles.meta}>
                  <Text style={styles.metaLabel}>Category: </Text>
                  {meal.strCategory}
                </Text>
              ) : null}

              {/* Ingredients */}
              <Text style={styles.sectionTitle}>Ingredients</Text>
              {ingredients.length ? (
                <View style={styles.ingredientsList}>
                  {ingredients.map((row, idx) => (
                    <View key={`${row.ingredient}-${idx}`} style={styles.ingredientRow}>
                      <Text style={styles.bullet}>{'\u2022'}</Text>
                      <Text style={styles.ingredientText}>
                        {row.measure ? `${row.measure} ` : ''}
                        {row.ingredient}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.bodyMuted}>No ingredients listed.</Text>
              )}

              {/* Instructions */}
              <Text style={styles.sectionTitle}>Instructions</Text>
              <Text style={styles.body}>
                {meal.strInstructions?.trim() ? meal.strInstructions.trim() : 'No instructions provided.'}
              </Text>
            </View>
          ) : (
            // This only appears briefly on first load before the fetch completes.
            <View style={styles.card}>
              <Text style={styles.bodyMuted}>No recipe loaded yet.</Text>
            </View>
          )}

          {/* Footer spacing so the content isn't jammed against the bottom on mobile */}
          <View style={styles.footerSpace} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Styles are intentionally "mobile app-ish":
 * - single column
 * - large readable text
 * - rounded card + button
 * - subtle shadows/borders for depth
 */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B1220', // deep navy background (mobile-app feel)
  },
  scrollContent: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  container: {
    width: '100%',
    maxWidth: 430, // requirement: max width on web, centered
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.2,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 20,
    color: '#CBD5E1',
  },
  button: {
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },
  buttonPressed: {
    backgroundColor: '#1D4ED8',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#E2E8F0',
    fontSize: 14,
  },
  errorCard: {
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#2B1B1B',
    borderWidth: 1,
    borderColor: '#7F1D1D',
  },
  errorTitle: {
    color: '#FCA5A5',
    fontSize: 16,
    fontWeight: '800',
  },
  errorBody: {
    marginTop: 6,
    color: '#FEE2E2',
    fontSize: 14,
    lineHeight: 20,
  },
  errorHint: {
    marginTop: 6,
    color: '#FECACA',
    fontSize: 13,
  },
  card: {
    marginTop: 16,
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#111A2C',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
  },
  recipeName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#F8FAFC',
  },
  recipeImage: {
    marginTop: 12,
    width: '100%',
    height: 200,
    borderRadius: 16,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
  imageFallback: {
    marginTop: 12,
    width: '100%',
    height: 200,
    borderRadius: 16,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageFallbackText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    marginTop: 10,
    color: '#E2E8F0',
    fontSize: 14,
  },
  metaLabel: {
    color: '#94A3B8',
    fontWeight: '700',
  },
  sectionTitle: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: '900',
    color: '#F8FAFC',
  },
  ingredientsList: {
    marginTop: 10,
    gap: 8,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bullet: {
    width: 18,
    color: '#93C5FD',
    fontSize: 16,
    lineHeight: 20,
    marginTop: 1,
  },
  ingredientText: {
    flex: 1,
    color: '#E2E8F0',
    fontSize: 14,
    lineHeight: 20,
  },
  body: {
    marginTop: 10,
    color: '#E2E8F0',
    fontSize: 14,
    lineHeight: 21,
  },
  bodyMuted: {
    marginTop: 10,
    color: '#94A3B8',
    fontSize: 14,
    lineHeight: 21,
  },
  footerSpace: {
    height: 24,
  },
});

