// External imports
import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import * as d3tile from 'd3-tile';

// Internal imports
import { useLimitsStore, SYSTEM } from './config';

// Styles
//import './Timeseries.css';

//
// Timeseries Functional App
//
export default function Map({
    data,
    time,
    theme,
    height,
    width
}) {
    //
    // References
    //
    const container = useRef(null);

    // Constants
    const LIMITS = useLimitsStore((state) => state);
    const lightUrl = "https://api.mapbox.com/styles/v1/gruchall/clce0jz7y001c16l7n1jyr4lz/tiles/{z}/{x}/{y}?access_token={MAPBOX_ACCESS_TOKEN}"
    const darkUrl = "https://api.mapbox.com/styles/v1/gruchall/clce1i07e008n14qqjyk4137x/tiles/{z}/{x}/{y}?access_token={MAPBOX_ACCESS_TOKEN}"
    const k = 462790.5885192422; 
    const tx = 206743.02420877223; 
    const ty = 29343.605448502218; 

    //
    // Memos
    //
    const projection = useMemo(() => {
        const tau = 2 * Math.PI;

        return d3.geoMercator()
            .scale(k / tau)
            .translate([tx, ty]);
    }, []);

    const Fscale = useMemo(() => {
        return d3.scaleLinear()
            .domain([0, Math.max(Math.abs(60 - LIMITS['f'].min), Math.abs(60 - LIMITS['f'].max))])
            .range([.5 * 0.0001 * projection.scale(), (height / 120) * 0.0001 * projection.scale()])
            .clamp(true);;
    }, [height, projection, LIMITS]);

    const Pscale = useMemo(() => {
        return d3.scaleLinear()
            .domain([LIMITS['P'].min, LIMITS['P'].max])
            .range([.5 * 0.0001 * projection.scale(), (height / 120) * 0.0001 * projection.scale()])
            .clamp(true);;
    }, [height, projection, LIMITS]);

    const colorScale = useMemo(() => {
        return d3.scaleSequential(d3.interpolatePiYG).domain([-1.5, 1.5]).clamp(true);
    }, [])

    function url(template, d, tileSize) {
        return template
            .replace("{scale}", "")
            .replace("{x}", d[0])
            .replace("{y}", d[1])
            .replace("{z}", d[2]);
    }

    function ramp(color, n = 256) {
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = n;
        const context = canvas.getContext("2d");
        for (let i = 0; i < n; ++i) {
            context.fillStyle = color(i / (n - 1));
            context.fillRect(0, i, 1, 1);
        }
        return canvas;
    }

    // 
    // Effects
    //
    useEffect(() => {
        if (container.current) {
            const tiles = d3tile.tile()
                .size([width, height])
                .scale(k)
                .translate([tx, ty])();

            let svg = d3.select(container.current);

            svg.append('g')
                .attr("id", "basemap")
                .attr("pointer-events", "none")
                .selectAll("image")
                .data(tiles, d => d).join("image")
                .attr("xlink:href", d => url(lightUrl, d, 256))
                .attr("x", ([x]) => (x + tiles.translate[0]) * tiles.scale)
                .attr("y", ([, y]) => (y + tiles.translate[1]) * tiles.scale)
                .attr("width", tiles.scale)
                .attr("height", tiles.scale);

            svg.append("g")
                .attr("id", "nodes")
                .selectAll("Nodes")
                .data(SYSTEM.nodes).enter()
                .append("ellipse")
                .attr("class", "generators")
                .attr('cx', function (d) { return projection([d.lon, d.lat])[0] })
                .attr('cy', function (d) { return projection([d.lon, d.lat])[1] })
                .attr('rx', function (d) { return 0.0001 * projection.scale(); })
                .attr('ry', function (d) { return 0.0001 * projection.scale(); })
                .attr('fill', 'white')
                .attr('fill-opacity', 0.95)
                .attr('stroke', '#000')
                .attr('stroke-width', 1.0)

            svg.append("g")
                .attr("id", "lines")
                .selectAll("Lines")
                .data(SYSTEM.lines).enter().append("path")
                .attr("class", "line")
                .attr("d", function (d) {
                    const n0 = SYSTEM.nodes.find(node => node.name === d[0]);
                    const n1 = SYSTEM.nodes.find(node => node.name === d[1]);
                    return "M" + projection([n0.lon, n0.lat]) + "L" + projection([n1.lon, n1.lat]);
                })
                .attr("stroke", "#000")
                .attr("stroke-opacity", 0.25)
                .attr("stroke-width", 2);

            svg.append("g")
                .attr("id", "labels")
                .selectAll("Nodes")
                .data(SYSTEM.nodes).enter().append("text")
                .attr('x', function (d) { return projection([d.lon, d.lat])[0] })
                .attr('y', function (d) { return projection([d.lon, d.lat])[1] })
                .attr('fill', '#000')
                .attr('text-anchor', 'middle')
                .attr('dy', '0.4em')
                .text(function (d) { return d.name[d.name.length - 1] })

            // Legend
            const colormap_height = 250;
            const colormap_top = height - colormap_height - 50;
            const axisLeft = d3.axisRight(d3.scaleSequential().range([0, colormap_height]).domain([60 - 1.5, 60 + 1.5])).ticks(5);
            const axisP = d3.axisBottom(d3.scaleLinear().domain([-15, 15]).range([0, 126])).tickValues([-15, 15]).tickFormat(Math.abs);
            const axisF = d3.axisLeft(d3.scaleLinear().domain([-3.5, 3.5]).range([0, 126])).tickValues([-3.5, 3.5]).tickFormat(Math.abs);

            svg.append("image")
                .attr("x", width - 100)
                .attr("y", colormap_top)
                .attr("width", 25)
                .attr("height", colormap_height)
                .attr("preserveAspectRatio", "none")
                .attr("xlink:href", ramp(colorScale.copy().domain([0, 1])).toDataURL());

            svg.append("g")
                .attr("id", "axes")
                .attr("transform", "translate(" + (width - 70).toString() + "," + colormap_top + ")")
                .call(axisLeft);

            let legend_text = svg.append("g").attr("id", "legend");
            let legend_top = colormap_top;
            let legend_center = width - 270;

            legend_text.append("text")
                .attr("x", width - 20)
                .attr("y", colormap_top + colormap_height / 2)
                .attr("writing-mode", "tb")
                .attr("text-anchor", "middle")
                .text("Frequency (Hz)")

            svg.append("g")
                .attr("id", "glyph_legend_x")
                .attr("transform", "translate(" + (legend_center).toString() + "," + (legend_top).toString() + ")")
                .call(axisP);

            svg.append("g")
                .attr("id", "glyph_legend_y")
                .attr("transform", "translate(" + (legend_center + Fscale.range()[1]).toString() + "," + (legend_top - Fscale.range()[1]).toString() + ")")
                .call(axisF);

            svg.append("circle")
                .attr("cx", legend_center + Fscale.range()[1])
                .attr("cy", legend_top)
                .attr("r", Pscale(0))
                .attr("stroke", "#888")
                .attr("fill", "#00000000")

            svg.append("circle")
                .attr("cx", legend_center + Fscale.range()[1])
                .attr("cy", legend_top)
                .attr("r", Pscale(5))
                .attr("stroke", "#888")
                .attr("fill", "#00000000")

            svg.append("circle")
                .attr("cx", legend_center + Fscale.range()[1])
                .attr("cy", legend_top)
                .attr("r", Pscale(10))
                .attr("stroke", "#888")
                .attr("fill", "#00000000")

            legend_text.append("text")
                .attr("x", legend_center + 2 * Fscale.range()[1])
                .attr("y", legend_top)
                .attr("font-size", "0.75em")
                .attr("font-color", "#888")
                .attr('dy', '-0.5em')
                .attr('dx', "-1.0em")
                .text("P (MW)")

            legend_text.append("text")
                .attr("x", legend_center + Fscale.range()[1])
                .attr("y", legend_top + Fscale.range()[1])
                .attr("font-size", "0.75em")
                .attr("writing-mode", "tb")
                .attr('dx', '1.0em')
                .attr('dy', '-1.0em')
                .text("F deviation (Hz)")

        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [container]);

    useEffect(() => {
        if (container.current && data.length) {
            d3.select("#nodes").selectChildren()
                .attr('rx', function (d) {
                    return Pscale(data[time][d.name + "_P"]);
                })
                .attr('ry', function (d) {
                    return Fscale(Math.abs(60 - data[time][d.name + "_f"]));
                })
                .attr('fill', function (d) { return colorScale((60 - data[time][d.name + "_f"])) })
        }
    }, [container, time, data, Fscale, Pscale, colorScale])

    useEffect(() => {
        d3.select("#basemap").selectChildren()
            .attr("xlink:href", d => url(theme === 'light' ? lightUrl : darkUrl, d, 256));
        d3.select("#lines").selectChildren()
            .attr("stroke", theme === 'light' ? '#000' : '#fff');
        d3.select("#legend").selectChildren()
            .attr("fill", theme === 'light' ? '#000' : '#fff')
    }, [theme])

    //
    // Renderer
    //
    return (
        <svg width={width} height={height} style={{ position: "absolute", right: "0px" }} ref={container}>
            <filter id="lighting" colorInterpolationFilters='sRGB'>
                <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
                <feColorMatrix in="blur" mode="matrix" result="cm" values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1 1 1 21 -19' />
            </filter>
        </svg>
    );
};
