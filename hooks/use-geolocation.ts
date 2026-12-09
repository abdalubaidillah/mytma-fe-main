"use client";

import { useState, useCallback, useRef } from "react";

export interface GeolocationState {
    latitude: number | null;
    longitude: number | null;
    accuracy: number | null;
    error: string | null;
    isLoading: boolean;
    timestamp: number | null;
}

export interface UseGeolocationReturn extends GeolocationState {
    requestLocation: () => void;
    isSupported: boolean;
    /** Distance in meters from a reference point */
    distanceFrom: (lat: number, lng: number) => number | null;
}

/**
 * Calculate distance between two coordinates using the Haversine formula
 * Returns distance in meters
 */
function haversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export default function useGeolocation(): UseGeolocationReturn {
    const [state, setState] = useState<GeolocationState>({
        latitude: null,
        longitude: null,
        accuracy: null,
        error: null,
        isLoading: false,
        timestamp: null,
    });

    const watchIdRef = useRef<number | null>(null);

    const isSupported =
        typeof window !== "undefined" && "geolocation" in navigator;

    const requestLocation = useCallback(() => {
        if (!isSupported) {
            setState((prev) => ({
                ...prev,
                error: "Geolocation tidak didukung oleh browser Anda",
                isLoading: false,
            }));
            return;
        }

        setState((prev) => ({ ...prev, isLoading: true, error: null }));

        // Clear previous watch if any
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setState({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    error: null,
                    isLoading: false,
                    timestamp: position.timestamp,
                });
            },
            (err) => {
                let errorMessage = "Gagal mendapatkan lokasi";
                switch (err.code) {
                    case err.PERMISSION_DENIED:
                        errorMessage =
                            "Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser.";
                        break;
                    case err.POSITION_UNAVAILABLE:
                        errorMessage =
                            "Informasi lokasi tidak tersedia. Pastikan GPS aktif.";
                        break;
                    case err.TIMEOUT:
                        errorMessage =
                            "Waktu permintaan lokasi habis. Coba lagi.";
                        break;
                }
                setState((prev) => ({
                    ...prev,
                    error: errorMessage,
                    isLoading: false,
                }));
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 60000, // Cache for 1 minute
            }
        );
    }, [isSupported]);

    const distanceFrom = useCallback(
        (lat: number, lng: number): number | null => {
            if (state.latitude === null || state.longitude === null)
                return null;
            return haversineDistance(state.latitude, state.longitude, lat, lng);
        },
        [state.latitude, state.longitude]
    );

    return {
        ...state,
        requestLocation,
        isSupported,
        distanceFrom,
    };
}
