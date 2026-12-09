"use client";

import React from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default icon issues with Leaflet in React
if (typeof window !== "undefined") {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
}

interface LocationMapProps {
    latitude: number;
    longitude: number;
    label?: string;
}

export function LocationMap({ latitude, longitude, label = "Lokasi Check In" }: LocationMapProps) {
    if (!latitude || !longitude) return null;

    return (
        <div className="h-[250px] w-full rounded-md overflow-hidden border z-0 relative">
            <MapContainer center={[latitude, longitude]} zoom={16} scrollWheelZoom={true} className="h-full w-full z-0">
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[latitude, longitude]}>
                    <Popup>{label}</Popup>
                </Marker>
            </MapContainer>
        </div>
    );
}
