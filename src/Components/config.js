/// for saving state across components
/// using zustand
import create from "zustand";

export const useLimitsStore = create((set) => ({
    t: {
        min: -0.891,
        max: 16.965,
    },
    P: {
        min: 0,
        max: 16,
    },
    Q: {
        min: -4.0,
        max: 3.5,
    },
    f: {
        min: 56.5,
        max: 61.5,
    },
    v: {
        min: 0.9,
        max: 1.1,
    },
    Wpq: {
        min: -275000,
        max: 1000000,
    },
    Wp: {
        min: -275000,
        max: 1000000,
    },
    Wq: {
        min: -275000,
        max: 1000000,
    }
}));

export const SYSTEM = {
    lines: [['IBR1', 'SG6'], ['IBR2', 'SG5'], ['IBR2', 'SG6'], ['IBR3', 'SG6'], ['IBR3', 'IBR4'], ['IBR4', 'SG5'], ['IBR4', 'SG7']],
    nodes: [
        {name: 'IBR1', lat: 21.985632595813932, lon: -159.748455627510521, P:0, f:60 },
        {name: 'IBR2', lat: 21.9082, lon: -159.49221, P:0, f:60 },
        {name: 'IBR3', lat: 22.130042160685424, lon: -159.30362178989404, P:0, f:60 },
        {name: 'IBR4', lat: 22.015088514023202, lon: -159.3803323529571, P:0, f:60 },
        {name: 'SG5',  lat: 21.969757156831704, lon: -159.37868659186077, P:0, f:60 },
        {name: 'SG6',  lat: 22.000865392553987, lon: -159.61115486707905, P:0, f:60 },
        {name: 'SG7',  lat: 21.9900077983605015, lon: -159.3999612141915, P:0, f:60 }
    ]
};

export const useTopologyStore = create((set) => ({
    lines: [['IBR1', 'SG6'], ['IBR2', 'SG5'], ['IBR2', 'SG6'], ['IBR3', 'SG6'], ['IBR3', 'IBR4'], ['IBR4', 'SG5'], ['IBR4', 'SG7']],
    nodes: [
        {name: 'IBR1', lat: 21.985632595813932, lon: -159.748455627510521, P:0, f:60 },
        {name: 'IBR2', lat: 21.9082, lon: -159.49221, P:0, f:60 },
        {name: 'IBR3', lat: 22.130042160685424, lon: -159.30362178989404, P:0, f:60 },
        {name: 'IBR4', lat: 22.015088514023202, lon: -159.3803323529571, P:0, f:60 },
        {name: 'SG5',  lat: 21.969757156831704, lon: -159.37868659186077, P:0, f:60 },
        {name: 'SG6',  lat: 22.000865392553987, lon: -159.61115486707905, P:0, f:60 },
        {name: 'SG7',  lat: 21.9900077983605015, lon: -159.3999612141915, P:0, f:60 }
    ]
}));

