/**
 * @module utils/recommendation.ts
 * Ranks video categories by how well they match the viewer's interest weights.
 */
export interface RecommendationScore {
  category: string;
  confidence: number;
}

export function scoreInterestCategories(
  userWeights: number[],
  categoryMatrix: Array<{ category: string; vector: number[] }>
): RecommendationScore[] {
  return categoryMatrix
    .map(({ category, vector }) => {
      const dot = userWeights.reduce((sum, weight, i) => sum + weight * (vector[i] ?? 0), 0);
      return { category, confidence: Math.min(99, Math.max(60, Math.round(dot * 100))) };
    })
    .sort((a, b) => b.confidence - a.confidence);
}
