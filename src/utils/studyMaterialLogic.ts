import type { StudyMaterial, StudyMaterialFilters } from '../types/opportunity.ts';
import { normalizeText } from './opportunityLogic.ts';

export const STUDY_SUBJECTS = [
  'DSA & Algorithms',
  'Operating Systems',
  'Database Management (DBMS)',
  'Computer Networks',
  'AI & Machine Learning',
  'System Design & Architecture',
  'Web & Full Stack',
  'Cybersecurity',
  'Core CS & Linux Tools',
  'GATE & Placement Prep',
] as const;

export const STUDY_FORMATS = [
  'Open Textbook (PDF/Web)',
  'Video Lecture Series',
  'Interactive Sheet & Problems',
  'GitHub Study Guide',
  'Lecture Notes & Slides',
] as const;

export function getAverageRating(ratingSum: number, ratingCount: number): number {
  if (ratingCount <= 0) return 0;
  return Math.round((ratingSum / ratingCount) * 10) / 10;
}

export function computeUpdatedRating(
  currentSum: number,
  currentCount: number,
  newStars: number,
  previousStars?: number | null
): { ratingSum: number; ratingCount: number; averageRating: number } {
  const clamped = Math.min(5, Math.max(1, Math.round(newStars)));
  const hasPrev = typeof previousStars === 'number' && previousStars >= 1 && previousStars <= 5;
  const ratingSum = hasPrev ? currentSum - previousStars + clamped : currentSum + clamped;
  const ratingCount = hasPrev ? currentCount : currentCount + 1;
  return {
    ratingSum,
    ratingCount,
    averageRating: getAverageRating(ratingSum, ratingCount),
  };
}

export function filterAndSortStudyMaterials(
  materials: StudyMaterial[],
  filters: StudyMaterialFilters
): StudyMaterial[] {
  const searchNorm = filters.search ? normalizeText(filters.search) : '';

  const filtered = materials.filter((item) => {
    if (filters.subject && filters.subject !== 'All' && item.subject !== filters.subject) {
      return false;
    }
    if (filters.format && filters.format !== 'All' && item.format !== filters.format) {
      return false;
    }
    if (filters.difficulty && filters.difficulty !== 'All' && item.difficulty !== filters.difficulty) {
      return false;
    }
    if (
      filters.semester &&
      filters.semester !== 'All' &&
      item.semesterTag !== 'All Semesters' &&
      item.semesterTag !== filters.semester
    ) {
      return false;
    }
    if (searchNorm) {
      const hay = normalizeText(
        [item.title, item.author, item.subject, item.format, item.description, ...item.topics].join(' ')
      );
      const terms = searchNorm.split(' ').filter(Boolean);
      if (!terms.every((t) => hay.includes(t))) {
        return false;
      }
    }
    return true;
  });

  const sortBy = filters.sortBy || 'highest_rated';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'most_rated') {
      return b.ratingCount - a.ratingCount || b.averageRating - a.averageRating;
    }
    if (sortBy === 'beginner_first') {
      const rank: Record<string, number> = { Beginner: 0, Intermediate: 1, Advanced: 2 };
      return (rank[a.difficulty] ?? 1) - (rank[b.difficulty] ?? 1) || b.averageRating - a.averageRating;
    }
    // Default: highest_rated
    return b.averageRating - a.averageRating || b.ratingCount - a.ratingCount;
  });
}
