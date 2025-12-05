// External imports
import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';

// Internal imports
import { useLimitsStore, SYSTEM } from './config';

// Styles
import './Trajectory.css';

//
// Trajectory Functional App
//
export default function Trajectory({
    xdims,
    ydims,
    data,
    time,
    duration,
    colormap,
    alpha,
    theme,
    size
}) {
    // References
    const container = useRef(null);

    // State variables
    const [color, setColor] = useState('#000000');

    // Constants
    const LIMITS = useLimitsStore((state) => state);
    const TOPOLOGY = SYSTEM.lines;

    // 
    // Memos
    //
    let lines = useMemo(() => {
        let gens = ydims.map((y) => y.split("_")[0]);
        return TOPOLOGY.filter(line => gens.includes(line[0]) && gens.includes(line[1]));
    }, [ydims, TOPOLOGY]);

    let x = useMemo(() => {
        return xdims[0].split("_")[1];
    }, [xdims])

    let y = useMemo(() => {
        return ydims[0].split("_")[1];
    }, [ydims])

    let xscale = useMemo(() => {
        return d3.scaleLinear().domain([LIMITS[x].min, LIMITS[x].max]).range([5, size - 5]);
    }, [x, size, LIMITS]);

    let yscale = useMemo(() => {
        return d3.scaleLinear().domain([LIMITS[y].min, LIMITS[y].max]).range([size - 5, 5]);
    }, [y, size, LIMITS]);

    let axisLeft = d3.axisRight(yscale);
    let axisBottom = d3.axisTop(xscale);
    
    //
    // Effects
    //
    useEffect(() => {
        if (container.current) {
            setColor(getComputedStyle(container.current).color);
            //setBackground(getComputedStyle(container.current).backgroundColor);

            if (xdims[0] === ydims[0]) {
                const svg = d3.select(container.current);
                svg.select('#left').call(axisLeft);
                svg.select('#bottom').call(axisBottom);
            }
            else {
                const canvas = container.current;
                var ctx = canvas.getContext("2d");
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                let start = time < duration ? 0 : time - duration;
                let scale = Math.log(size / 50);

                // Draw the topology
                for (let i = 0; i < lines.length; i++) {
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 0.75 * scale;
                    ctx.beginPath();
                    ctx.moveTo(xscale(data[time][lines[i][0] + "_" + x]), yscale(data[time][lines[i][0] + "_" + y]))
                    ctx.lineTo(xscale(data[time][lines[i][1] + "_" + x]), yscale(data[time][lines[i][1] + "_" + y]))
                    ctx.stroke();
                }

                // Draw the trajectory
                for (let i = 0; i < Math.min(xdims.length, ydims.length); i++) {
                    let x = xdims[i];
                    let y = ydims[i];

                    let gx = x.split("_")[0];
                    let gy = y.split("_")[0];

                    ctx.lineWidth = 0.15 * scale;
                    ctx.strokeStyle = colormap(data, time, x, y, color);// + '2f';
                    ctx.globalAlpha = alpha;
                    
                    ctx.beginPath();
                    ctx.moveTo(xscale(data[start][x]), yscale(data[start][y]));
                    for (let i = start; i <= time; i++) {
                        ctx.lineTo(xscale(data[i][x]), yscale(data[i][y]));
                    }
                    ctx.stroke();

                    ctx.beginPath();
                    ctx.fillStyle = colormap(data, time, y, y, color);
                    ctx.lineWidth = 0.15 * scale;
                    ctx.strokeStyle = color;
                    ctx.globalAlpha = 0.75;

                    ctx.arc(xscale(data[time][x]), yscale(data[time][y]), 5 * scale, 0, 2 * Math.PI, true);
                    ctx.fill();
                    ctx.stroke();


                    if (gx === gy) {
                        ctx.globalAlpha = 1;
                        ctx.fillStyle = color;
                        ctx.font = (8 * scale).toString() + "px Arial";
                        ctx.fillText(gx[gx.length - 1], xscale(data[time][x]) - 2 * scale, yscale(data[time][y]) + 3 * scale);
                    }
                    else {
                        ctx.beginPath();
                        ctx.fillStyle = colormap(data, time, x, x, color);
                        ctx.arc(xscale(data[time][x]), yscale(data[time][y]), 5 * scale, -5 * Math.PI / 4, -9 * Math.PI / 4, true);
                        ctx.fill();
                        ctx.globalAlpha = 1;
                        ctx.fillStyle = color;
                        ctx.font = (6 * scale).toString() + "px Arial";
                        ctx.fillText(gx[gx.length - 1], xscale(data[time][x]) - 0.5 * scale, yscale(data[time][y]) + 4 * scale);
                        ctx.fillText(gy[gy.length - 1], xscale(data[time][x]) - 3 * scale, yscale(data[time][y]));
                    }
                }
            }
        }
    }, [container, xdims, ydims, time ,alpha, axisBottom, axisLeft, color, colormap, data, duration, lines, size, x, xscale, y, yscale]);

    //
    // Render
    //
    axisLeft.ticks(3);
    axisBottom.ticks(3);

    if (xdims[0] === ydims[0]) {
        let fs = Math.max(0.5, (0.75 * Math.log(size / 50))).toString() + "em";
        let axes_fs = (0.5 * Math.log(size / 50)).toString() + "em";

        return (
            <span className={`diagonal ${theme}`} width={size} height={size}>
                <svg width={size} height={size} ref={container}>
                    <g id="left" style={{ fontSize: axes_fs }} transform="translate(5, 0)"></g>
                    <g id="bottom" style={{ fontSize: axes_fs }} transform={"translate(0," + (size - 5).toString() + ")"}></g>
                    <text textAnchor="middle" style={{ fontSize: fs }} x={size / 2} y={size / 2} fill={color}>{ydims.length > 1 ? ydims[0].split("_")[1] : ydims[0]}</text>
                </svg>
            </span>
        )
    }
    else {
        return (
            <span className={`trajectory ${theme}`} width={size} height={size} >
                <canvas ref={container} width={size} height={size} ></canvas>
            </span>
        )
    }

}
