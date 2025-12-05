// External imports
import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';

// Internal imports
import { useLimitsStore, SYSTEM } from './config';

// Styles
import './Timeseries.css';

//
// Timeseries Functional App
//
export default function Timeseries({
    ydims,
    data,
    time,
    duration,
    colormap,
    theme,
    height,
    width
}) {
    //
    // References
    //
    const containerRef = useRef(null);
    const canvasRef = useRef(null);

    // 
    // State Variables
    //
    const limits = useLimitsStore((state) => state);
    const topology = SYSTEM.lines;

    //
    // Memos
    //
    let lines = useMemo(() => {
        let gens = ydims.map((y) => y.split("_")[0]);
        return topology.filter(line => gens.includes(line[0]) && gens.includes(line[1]));
    }, [ydims, topology]);

    let yscale = useMemo(() => {
        let v = ydims[0].split("_")[1]
        return d3.scaleLinear().domain([limits[v].min, limits[v].max]).range([height - 5, 5]);
    }, [ydims, height, limits]);

    // 
    // Effects
    //
    useEffect(() => {
        if (canvasRef.current && data) {
            let start = time < duration ? 0 : time - duration;
            let tscale = d3.scaleLinear().domain([data[start].t, data[time > duration ? time : duration].t]).range([5, width - height/2 - 5]);
            let scale = Math.log(height / 50);
            const color = getComputedStyle(canvasRef.current).color;

            var canvas = canvasRef.current;
            var ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw the topology
            ctx.strokeStyle = color;
            ctx.lineWidth = 0.1 * scale;

            ydims.forEach(y => {
                let v = y.split("_")[1];

                for (let i = 0; i < lines.length; i++) {
                    let cx = tscale(data[time]['t']);
                    let cy = (yscale(data[time][lines[i][0] + "_" + v]) + yscale(data[time][lines[i][1] + "_" + v])) / 2;
                    let r = Math.abs(yscale(data[time][lines[i][0] + "_" + v]) - yscale(data[time][lines[i][1] + "_" + v])) / 2
                 
                    ctx.beginPath();
                    ctx.setLineDash([]);
                    ctx.arc(cx, cy, r, -0.5 * Math.PI, 0.5 * Math.PI, false);
                    ctx.stroke();
                }
            });
            ctx.setLineDash([]);

            ydims.forEach(y => {
                let g = y.split("_")[0];

                ctx.strokeStyle = colormap(data, time, y, y);
                ctx.beginPath();
                ctx.moveTo(tscale(data[start]['t']), yscale(data[start][y]));
                for (let i = start; i <= time; i++) {
                    ctx.lineTo(tscale(data[i]['t']), yscale(data[i][y]));
                }
                ctx.lineWidth = 0.5 * scale;
                ctx.stroke();

                ctx.beginPath();
                ctx.fillStyle = colormap(data, time, y, y);
                ctx.arc(tscale(data[time]['t']), yscale(data[time][y]), 5 * scale, 0, 2 * Math.PI, true);
                ctx.fill();

                ctx.fillStyle = color;
                ctx.font = (8 * scale).toString() + "px Arial";
                ctx.fillText(g[g.length - 1], tscale(data[time]['t']) - 2 * scale, yscale(data[time][y]) + 3 * scale);


            });
        }
    }, [canvasRef, ydims, time, duration, colormap, data, height, lines, width, yscale]);

    //
    // Render
    //
    return (
        <span ref={containerRef} width={width} height={height} className={`timeseries ${theme}`}>
            <canvas height={height} width={width} className={theme} ref={canvasRef}></canvas>
        </span>
    )
}
