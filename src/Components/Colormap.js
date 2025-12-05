import * as d3 from 'd3';

const genColormap = d3.scaleOrdinal()
    .domain(['IBR1', 'IBR2', 'IBR3', 'IBR4', 'SG5', 'SG6', 'SG7'])
    .range(['#464ef3', '#1f78b4', '#b2df8a', '#33a02c', '#fb9a99', '#fdbf6f', '#ff7f00']);


const colorByNone = () => {
    return "#888888";
}

const colorByGenerator = (data, time, x, y, base="#000000") => {
    let xGen = x.split("_")[0];
    let yGen = y.split("_")[0];

    if (xGen !== yGen) return base;

    return genColormap(xGen);
}

export const colorFunction = {
    None : colorByNone,
    Generators : colorByGenerator,
}
