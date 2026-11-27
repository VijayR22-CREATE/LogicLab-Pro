# LogicLab Pro

**Interactive Digital Logic Design & Simulation Platform**  
A beginner-friendly engineering workbench built with HTML, CSS, JavaScript, SVG and a Java HTTP server.

## Run on Windows
1. Install a Java JDK (JDK 17 or newer).
2. Extract the ZIP.
3. Open the extracted `LogicLab_Pro` folder.
4. Double-click `run.bat`.
5. Your browser should open at `http://localhost:8000`.

If the browser does not open automatically, enter `http://localhost:8000` manually.

## Run on macOS / Linux
Open a terminal in the project folder and run:
```bash
chmod +x run.sh
./run.sh
```
Then open `http://localhost:8000`.

## Features
- Professional dark interface with light theme toggle.
- AND, OR, NOT, NAND, NOR, XOR and XNOR gates.
- Input and output pins with editable labels and binary input values.
- Gate-to-gate wiring, multiple fan-out connections and multi-level circuits.
- Drag components from the palette; move components on the workspace.
- Click-to-connect: select **Connect**, click an output pin, then an input pin.
- Select, delete, duplicate, undo and redo.
- Live combinational simulation and loop / unconnected-input warnings.
- Truth table generation for up to 8 primary inputs (up to 256 rows).
- Gate-level Boolean expression display.
- Half adder, full adder, 2:1 multiplexer and 2:4 decoder presets.
- Save / load circuit JSON and export the drawing as SVG.
- Zoom controls and fit view.

## Important usage notes
- A gate's output pin is on its right; input pins are on its left.
- To connect two components, choose **Connect**, click the source output, then the destination input.
- To create branches (fan-out), repeat the process from the same output pin.
- Input values can be changed by selecting an input component and changing its value in the Inspector.
- A truth table requires at least one input and one output component.
- The truth table is limited to 8 inputs for responsiveness.
- This version focuses on combinational logic. Clocked sequential components (flip-flops, counters and timing diagrams) are not implemented yet.

## Project structure
```text
LogicLab_Pro/
├── src/
│   └── Main.java
├── web/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── run.bat
├── run.sh
└── README.md
```

## Technology
- Java `HttpServer`: serves the local application.
- HTML: application structure.
- CSS: responsive professional interface and themes.
- JavaScript: circuit graph, editing, evaluation and truth-table generation.
- SVG: scalable gate and wire drawing.

## Current limitations
This is a functional first complete release, not a commercial-grade EDA tool. It does not yet include true electrical net routing, PCB design, sequential circuit timing, K-map minimization, arbitrary Boolean equation parsing, or cloud hosting. The quick circuits are editable gate-level examples.
