"use client";

import { useEffect, useRef, useState } from "react";

type CountdownProps = {
    hours?: number;
    minutes?: number;
    seconds?: number;
    onFinish?: () => void;
};

export default function Countdown({
    hours = 0,
    minutes = 0,
    seconds = 0,
    onFinish
}: CountdownProps) {
    const totalDuration =
        (hours * 3600 + minutes * 60 + seconds) * 1000;

    const [remaining, setRemaining] = useState(() => totalDuration);

    const endTimeRef = useRef<number>(0);

    useEffect(() => {
        if (totalDuration <= 0) {
            onFinish?.();
            return;
        };

        endTimeRef.current = Date.now() + totalDuration;

        const timer = setInterval(() => {
            const diff = endTimeRef.current - Date.now();

            if (diff <= 0) {
                clearInterval(timer);
                setRemaining(0);
                onFinish?.();
            } else {
                setRemaining(diff);
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [totalDuration, onFinish]);

    const totalSeconds = Math.floor(remaining / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    const formatTime = (v: number) => String(v).padStart(2, "0");

    return (
        <div className="w-full flex flex-col justify-center items-center gap-4">
            <h4 className="scroll-m-20 text-xl font-semibold tracking-tight">
                {formatTime(h)}:{formatTime(m)}:{formatTime(s)}
            </h4>
        </div>
    );
};