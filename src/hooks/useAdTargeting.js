import { useState, useCallback } from 'react';
import { calcDistanceMeters } from '../components/home/geoUtils';

const STORAGE_KEY = 'la2eeha_user_interests';
const MAX_KEYWORDS = 50;

const DEFAULT_INTERESTS = {
  keywords: {},
  categoryScores: {},
  placeNames: {},
  updatedAt: 0,
};

export function getUserInterests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_INTERESTS };
    const parsed = JSON.parse(raw);
    return {
      keywords: parsed?.keywords && typeof parsed.keywords === 'object' ? parsed.keywords : {},
      categoryScores:
        parsed?.categoryScores && typeof parsed.categoryScores === 'object'
          ? parsed.categoryScores
          : {},
      placeNames:
        parsed?.placeNames && typeof parsed.placeNames === 'object' ? parsed.placeNames : {},
      updatedAt: parsed?.updatedAt || 0,
    };
  } catch {
    return { ...DEFAULT_INTERESTS };
  }
}

function saveUserInterests(data) {
  try {
    const payload = {
      ...data,
      updatedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return payload;
  } catch {
    return data;
  }
}

export function recordSearchKeyword(rawQuery) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (q.length < 2) return getUserInterests();

  const current = getUserInterests();
  const nextKeywords = { ...current.keywords };
  nextKeywords[q] = (nextKeywords[q] || 0) + 1;

  // Keep only top MAX_KEYWORDS by count
  const entries = Object.entries(nextKeywords);
  if (entries.length > MAX_KEYWORDS) {
    entries.sort((a, b) => b[1] - a[1]);
    const trimmed = Object.fromEntries(entries.slice(0, MAX_KEYWORDS));
    return saveUserInterests({ ...current, keywords: trimmed });
  }

  return saveUserInterests({ ...current, keywords: nextKeywords });
}

export function recordCategoryInterest(categoryId, weight = 1) {
  if (!categoryId) return getUserInterests();
  const current = getUserInterests();
  const nextScores = { ...current.categoryScores };
  nextScores[categoryId] = (nextScores[categoryId] || 0) + weight;
  return saveUserInterests({ ...current, categoryScores: nextScores });
}

export function recordPlaceInterest(place) {
  if (!place) return getUserInterests();
  const current = getUserInterests();
  const nextScores = { ...current.categoryScores };
  const nextNames = { ...current.placeNames };

  if (place.category_id) {
    nextScores[place.category_id] = (nextScores[place.category_id] || 0) + 1;
  }
  if (place.name) {
    const key = place.name.trim().toLowerCase();
    if (key) {
      nextNames[key] = (nextNames[key] || 0) + 1;
    }
  }

  return saveUserInterests({
    ...current,
    categoryScores: nextScores,
    placeNames: nextNames,
  });
}

export function scorePlaceAd(ad, userCoords, interests = getUserInterests()) {
  let score = 0;
  let isRecommended = false;

  const place = ad.places || {};
  const catId = place.category_id || ad.category_id;
  if (catId && interests.categoryScores[catId]) {
    const catScore = interests.categoryScores[catId];
    score += catScore * 15;
    if (catScore >= 2) isRecommended = true;
  }

  const haystack = `${ad.title || ''} ${place.name || ''} ${place.description || ''} ${
    place.address || ''
  }`.toLowerCase();

  for (const [kw, count] of Object.entries(interests.keywords || {})) {
    if (kw && haystack.includes(kw)) {
      score += count * 20;
      isRecommended = true;
    }
  }

  let distanceM = null;
  if (
    userCoords &&
    typeof place.latitude === 'number' &&
    typeof place.longitude === 'number'
  ) {
    distanceM = calcDistanceMeters(
      userCoords.lat,
      userCoords.lng,
      place.latitude,
      place.longitude
    );
    // Closer places get up to +30 points
    score += Math.max(0, 30 - distanceM / 500);
  }

  return {
    ...ad,
    _score: score,
    _isRecommended: isRecommended,
    _distanceM: distanceM,
  };
}

export function scorePlatformAd(ad, interests = getUserInterests()) {
  let score = (Number(ad.priority) || 0) * 10;
  let isRecommended = false;

  if (ad.target_category_id && interests.categoryScores[ad.target_category_id]) {
    const catScore = interests.categoryScores[ad.target_category_id];
    score += catScore * 25;
    isRecommended = true;
  }

  const haystack = `${ad.title || ''} ${ad.subtitle || ''}`.toLowerCase();
  for (const [kw, count] of Object.entries(interests.keywords || {})) {
    if (kw && haystack.includes(kw)) {
      score += count * 20;
      isRecommended = true;
    }
  }

  return {
    ...ad,
    _score: score,
    _isRecommended: isRecommended,
  };
}

export function useAdTargeting() {
  const [interests, setInterests] = useState(() => getUserInterests());

  const recordSearch = useCallback((query) => {
    const updated = recordSearchKeyword(query);
    setInterests(updated);
  }, []);

  const recordCategory = useCallback((categoryId, weight = 1) => {
    const updated = recordCategoryInterest(categoryId, weight);
    setInterests(updated);
  }, []);

  const recordPlace = useCallback((place) => {
    const updated = recordPlaceInterest(place);
    setInterests(updated);
  }, []);

  const rankPlaceAds = useCallback(
    (ads, userCoords) => {
      return (ads || [])
        .map((ad) => scorePlaceAd(ad, userCoords, interests))
        .sort((a, b) => b._score - a._score);
    },
    [interests]
  );

  const rankPlatformAds = useCallback(
    (ads) => {
      return (ads || [])
        .map((ad) => scorePlatformAd(ad, interests))
        .sort((a, b) => b._score - a._score);
    },
    [interests]
  );

  return {
    interests,
    recordSearch,
    recordCategory,
    recordPlace,
    rankPlaceAds,
    rankPlatformAds,
  };
}
