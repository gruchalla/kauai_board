// External imports
import React, { useState, useEffect, useMemo } from 'react';
import Grid from '@mui/material/Grid';
import Drawer from '@mui/material/Drawer';
import Fab from '@mui/material/Fab';
import Checkbox from '@mui/material/Checkbox';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import IconButton from '@mui/material/IconButton';
import TuneIcon from '@mui/icons-material/Tune';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Slider from '@mui/material/Slider';
import Select from '@mui/material/Select';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCirclePlay, faCircleStop } from '@fortawesome/free-solid-svg-icons'
import * as d3 from 'd3';

// Internal imports
import TimeSeries from './TimeSeries'
import Trajectory from './Trajectory'
import Map from './Map'
import { useLimitsStore } from './config';
import { colorFunction } from './Colormap';

// Styles
import './Dashboard.css';

//
// Dashboard Functional App
//
export default function Dashboard({
    data
}) {
    // State Variables
    const [open, setOpen] = useState(false);
    const [time, setTime] = useState(400);
    const [duration, setDuration] = useState(908);
    const [speed, setSpeed] = useState(100);
    const [gens, setGens] = useState(['IBR1', 'IBR2', 'IBR3', 'IBR4', 'SG5', 'SG6'])
    const [vars, setVars] = useState(['P', 'Q', 'f', 'v', "Wpq"]);
    const [colormap, setColormap] = useState('Generators');
    const [alpha, setAlpha] = useState(0.25);
    const [playing, setPlay] = useState(true);
    const [timeIcon, setTimeIcon] = useState(faCircleStop);
    const [grouping, setGrouping] = useState('single');
    const [theme, setTheme] = useState('light');
    const [dimensions, setDimensions] = useState({
        width: window.innerWidth,
        height: window.innerHeight,
    });

    // Constants
    const GENERATORS = ['SG7', 'SG6', 'SG5', 'IBR4', 'IBR3', 'IBR2', 'IBR1'];
    const VARIABLES = ['P', 'Q', 'f', 'v', "Wpq", "Wp", "Wq"];
    const LIMITS = useLimitsStore((state) => state);

    //
    // Drawer UI event handlers
    //

    // Open/Close drawer
    const toggleDrawer = (o) => (event) => {
        setOpen(o);
    };

    // Change generators
    const toggleGens = (value) => () => {
        const currentIndex = gens.indexOf(value);
        const newChecked = [...gens];

        if (currentIndex === -1) {
            newChecked.push(value);
        } else {
            newChecked.splice(currentIndex, 1);
        }

        setGens(newChecked);
    };

    // Change variables
    const toggleVars = (value) => () => {
        const currentIndex = vars.indexOf(value);
        const newChecked = [...vars];

        if (currentIndex === -1) {
            newChecked.push(value);
        } else {
            newChecked.splice(currentIndex, 1);
        }

        setVars(newChecked);
    };

    // Set colormap
    const handleChange = (event) => {
        setColormap(event.target.value);
    };

    // Set trajectory alpha
    const handleAlphaChange = (event, a) => {
        setAlpha(a);
    };

    // Format time text
    const timeText = (value) => {
        return Math.round(timeScale.invert(value) * 100) / 100 + 's'
    }

    // Set current time
    const handleTimeChange = (event, newT) => {
        setTime(newT);
    };

    // Set time range
    const handleDurationChange = (event, d) => {
        setDuration(d);
    };

    // Set animation speed
    const handleSpeedChange = (event, s) => {
        setSpeed(s);
    };

    // Set grouping
    const handleGroupingChange = (event, g) => {
        setGrouping(g);
    };

    // Set theme
    const handleThemeChange = (event, t) => {
        setTheme(t);
    };

    // Start/stop animatio
    const toggleAnimation = () => (event) => {
        setPlay(playing => !playing);
    }

    // Capture dimensions
    const handleResize = () => {
        setDimensions({
            width: window.innerWidth,
            height: window.innerHeight,
        });
    }

    const handleKeyUp = (event) => {
        switch (event.key) {
            case 's':
                setPlay(playing => !playing);
                break;
            case '.':
            case '>':
                setTime(time => Math.min((time + 1000),(data.length - 1)));
                break;
            case ',':
            case '<':
                setTime(time => Math.max(0, (time - 1000)));
                break;
            case 'g':
                setGrouping(grouping => grouping === "single" ? "group" : "single");
                break;
            default:
        }
    }

    //
    // Effects
    // 

    // on mount
    useEffect(() => {
        window.addEventListener("resize", handleResize, false);
        return () => window.removeEventListener("resize", handleResize);
    });

    useEffect(() => {
        document.addEventListener("keyup", handleKeyUp);
        return () => document.removeEventListener("keyup", handleKeyUp);
    });

    // on time updates
    useEffect(() => {
        if (data && playing) {
            setTimeIcon(faCircleStop);
            var ticker = d3.interval(() => { setTime(time => (time + 1) % (data.length - 1)); }, speed);
            return () => { ticker.stop(); setTimeIcon(faCirclePlay) }
        }
    }, [data, playing, speed]);

    //
    // Memos
    //
    const maxD = useMemo(() => data.length - 1, [data]);
    const timeScale = useMemo(() => d3.scaleLinear().domain([LIMITS.t.min, LIMITS.t.max]).range([0, data.length - 1]), [data, LIMITS]);
    const dataKeys = useMemo(() => data.length ? Object.keys(data[0]) : [], [data]);

    // Create y-dimensions
    const ydims = useMemo(() => {
        return (grouping === 'single') ?
            gens.map((g, gid) => vars.map((v, vid) => g + "_" + v)).flat().filter(k => dataKeys.includes(k)).map((y) => [y]).reverse() :
            vars.map((y, id) => gens.map((g, gid) => g + "_" + y).flat().filter(k => dataKeys.includes(k))).reverse();
    }, [grouping, gens, vars, dataKeys]);

    // Create the diagrams
    const diagrams = useMemo(() => {
        let h = Math.max(50, (dimensions.height - (ydims.length * 5)) / (ydims.length ? ydims.length : 1));

        return ydims.map((y, id) =>
            <div className={`row`} style={{ width: 2.1 * h * (ydims.length + 1) }} key={id} id={id} >
                <TimeSeries className={`timfeseries ${theme}`} key={y + id} ydims={y} data={data} time={time} duration={duration} colormap={colorFunction[colormap]} theme={theme} width={h * ydims.length} height={h}></TimeSeries>
                {ydims.slice(0, id + 1).map((x) => <Trajectory key={x + y} ydims={y} xdims={x} data={data} time={time} duration={duration} colormap={colorFunction[colormap]} theme={theme} alpha={alpha} size={h}></Trajectory>)}
            </div>);
    }, [data, ydims, time, duration, colormap, alpha, dimensions, theme]);


    //
    // Render
    //
    return (
        <div className={theme} style={{ width: "1500px" }} >

            <Drawer open={open} sx={{ padding: 2 }}>
                <div>
                    <IconButton onClick={toggleDrawer(false)}>
                        <ChevronLeftIcon />
                    </IconButton>
                </div>
                <div className="drawerContainer">
                    <div className="headerTitle"><span>Time {timeText(time)}</span></div>
                    <Grid container spacing={2} sx={{ padding: 2 }}>
                        <Grid item xs={2}>
                            <IconButton onClick={toggleAnimation()}>
                                <FontAwesomeIcon icon={timeIcon} />
                            </IconButton>
                        </Grid>
                        <Grid item xs={2}>
                            Playback Speed:
                        </Grid>
                        <Grid item xs={8}>
                            <Slider
                                aria-label="Custom marks"
                                defaultValue={100}
                                value={speed}
                                min={0}
                                max={250}
                                step={50}
                                marks={true}
                                onChange={handleSpeedChange}
                                valueLabelDisplay="auto"
                            />
                        </Grid>
                        <Grid item xs={1.5}>
                            Time:
                        </Grid>
                        <Grid item xs={10.5} >
                            <Slider
                                aria-label="Custom marks"
                                defaultValue={0}
                                value={time}
                                min={0}
                                max={(data.length - 1)}
                                marks={[{ value: 429, label: '0' },]}
                                onChange={handleTimeChange}
                                valueLabelFormat={timeText}
                                valueLabelDisplay="auto"
                            />
                        </Grid>
                        <Grid item xs={1.5}>
                            Duration:
                        </Grid>
                        <Grid item xs={10.5} >
                            <Slider
                                aria-label="Custom marks"
                                defaultValue={908}
                                value={duration}
                                min={60}
                                max={maxD}
                                onChange={handleDurationChange}
                                valueLabelFormat={timeText}
                                valueLabelDisplay="auto"
                            />
                        </Grid>
                    </Grid>
                </div>
                <Grid container spacing={2} sx={{ width: "650px", padding: 2 }}>
                    <Grid item xs={6}>
                        <InputLabel id="gen-select-label">Generators</InputLabel>
                        <List sx={{ width: '100%', maxWidth: 300, bgcolor: 'background.paper', borderStyle: 'solid' }}>
                            {GENERATORS.map((value) => {
                                const labelId = `checkbox-list-label-${value}`;
                                return (
                                    <ListItem key={value} disablePadding>
                                        <ListItemButton role={undefined} onClick={toggleGens(value)} dense>
                                            <ListItemIcon>
                                                <Checkbox
                                                    edge="start"
                                                    checked={gens.indexOf(value) !== -1}
                                                    tabIndex={-1}
                                                    disableRipple
                                                    inputProps={{ 'aria-labelledby': labelId }}
                                                />
                                            </ListItemIcon>
                                            <ListItemText id={labelId} primary={value} />
                                        </ListItemButton>
                                    </ListItem>
                                );
                            })}
                        </List>
                    </Grid>
                    <Grid item xs={6}>
                        <InputLabel id="var-select-label">Values</InputLabel>
                        <List sx={{ width: '100%', maxWidth: 300, bgcolor: 'background.paper', borderStyle: 'solid' }}>
                            {VARIABLES.map((value) => {
                                const labelId = `checkbox-list-label-${value}`;
                                return (
                                    <ListItem key={value} disablePadding>
                                        <ListItemButton role={undefined} onClick={toggleVars(value)} dense>
                                            <ListItemIcon>
                                                <Checkbox
                                                    edge="start"
                                                    checked={vars.indexOf(value) !== -1}
                                                    tabIndex={-1}
                                                    disableRipple
                                                    inputProps={{ 'aria-labelledby': labelId }}
                                                />
                                            </ListItemIcon>
                                            <ListItemText id={labelId} primary={value} />
                                        </ListItemButton>
                                    </ListItem>
                                );
                            })}
                        </List>
                    </Grid>

                    <Grid item xs={12} >
                        <FormControl sx={{ width: "600px" }} >
                            <InputLabel id="demo-simple-select-label">colormap</InputLabel>
                            <Select
                                labelId="demo-simple-select-label"
                                id="color-select"
                                value={colormap}
                                label="Colormap"
                                onChange={handleChange}
                            >
                                <MenuItem value={"None"}>None</MenuItem>
                                <MenuItem value={"Generators"}>Generators</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={2}>
                        Line Alpha:
                    </Grid>
                    <Grid item xs={10}>
                        <Slider
                            aria-label="Custom marks"
                            defaultValue={0.25}
                            value={alpha}
                            min={0.1}
                            max={1}
                            step={0.05}
                            onChange={handleAlphaChange}
                            valueLabelDisplay="auto"
                        />
                    </Grid>
                    <Grid item xs={12}>
                        <ToggleButtonGroup sx={{ maxWidth: "600px" }}
                            color="primary"
                            value={grouping}
                            exclusive
                            fullWidth={true}
                            onChange={handleGroupingChange}
                        >
                            <ToggleButton value="single">Individual</ToggleButton>
                            <ToggleButton value="group">Group</ToggleButton>
                        </ToggleButtonGroup>
                    </Grid>

                    <Grid item xs={12}>
                        <ToggleButtonGroup sx={{ width: "600px" }}
                            color="standard"
                            value={theme}
                            exclusive
                            fullWidth={true}
                            onChange={handleThemeChange}
                        >
                            <ToggleButton value="light">Light Theme</ToggleButton>
                            <ToggleButton value="dark">Dark Theme</ToggleButton>
                        </ToggleButtonGroup>
                    </Grid>
                </Grid>
            </Drawer>

            <Map width={dimensions.width} height={dimensions.height + 20} theme={theme} data={data} time={time} sx={{ position: "absolute", top: "2px", right: "0px" }}></Map>
            <div style={{ position: "absolute", top: "2px", backgroundColor: "#00000000" }}>{diagrams}</div>
            <div style={{ position: "absolute", left: "50px", top: "4px", fontWeight: "bold", color: "#888888" }}>{timeText(time)} ({time})</div>
            <Fab style={{ position: 'fixed', top: 2, left: 2, opacity: 0.5 }} color="primary" aria-label="add" size="small" >
                <TuneIcon style={{ color: "black" }} onClick={toggleDrawer(true)} />
            </Fab>
        </div>
    )
}
//             
