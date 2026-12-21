# PID Lab

A browser-based simulator for tuning a PID controller. Adjust the gains, compare two controllers on the same plant, and export both runs for analysis in MATLAB or Python.

**[Open PID Lab](https://fsisic2etf.github.io/PIDLab/)** · [Faris Šišić](https://github.com/fsisic2etf) · University of Sarajevo

## A 60-second experiment

1. Leave the mass–spring–damper plant and unit setpoint selected.
2. Choose **Proportional only**. With Kp = 4, the output approaches 0.8.
3. Click **Compare** to save the current gains. Select **Balanced PID**. The integral action removes the 20% steady-state error.
4. Raise Kd from 0.60 to 1.00. Watch the overshoot fall from about 36% to 25%. Switch to **Control signal** to inspect the effort.
5. Export the CSV. The saved gains stay fixed when changing the plant, target or duration. Both traces use the same experiment conditions.

## Model and assumptions

The plant starts at rest. A positive step r is applied at time zero. The controller differentiates the measurement to avoid a setpoint kick.

```text
G(s) = g / (s² + a s + b)
e = r − y
u = Kp e + Ki ∫ e dt − Kd dy/dt
y″ = g u − a y′ − b y
```

| Normalized example | a | b | g |
| --- | ---: | ---: | ---: |
| Mass–spring–damper | 0.8 | 2 | 2 |
| DC motor speed | 5 | 6 | 6 |
| Thermal process | 1.5 | 0.5 | 0.5 |

The integrator uses fourth-order Runge–Kutta with a fixed step of 0.005 s. With Ki > 0 the characteristic polynomial is s³ + (a + g Kd)s² + (b + g Kp)s + g Ki. For these parameter ranges the Routh stability condition is (a + g Kd)(b + g Kp) > g Ki. Equality indicates marginal stability. With Ki = 0 the reduced second-order system is stable.

| Metric | Definition |
| --- | --- |
| Rise time | Time between first crossings of 10% and 90% of r |
| Overshoot | Maximum positive excess above r in the displayed window, as a percentage of r |
| Settling time | First sample after the last excursion outside ±2% of r, requiring stability and at least 0.5 s remaining in the window |
| Steady-state error | Stable systems only. Zero with integral action, otherwise 100 b / (b + g Kp) percent |

A dash indicates an unavailable measurement. A longer window can reveal later oscillations. The models omit saturation, sensor noise, delays and derivative filtering. These examples are intended for education. Real hardware requires separate identification and validation.

## Run and test

Open `index.html` locally. No package installation, build step or network access is required. To publish the linked demo, place these files at the root of the public **PIDLab** repository and enable GitHub Pages for the main branch at the root.

Run `node test.cjs` to compare the numerical solution with an analytical motor response, verify stability boundaries and check extreme slider settings.

## MATLAB example

```matlab
D = readtable('pid-lab.csv');
plot(D.t_s,D.y,'LineWidth',1.5)
hold on
plot(D.t_s,D.r,'--')
if ismember('saved_y',D.Properties.VariableNames)
    plot(D.t_s,D.saved_y,':','LineWidth',1.5)
    legend('Output','Setpoint','Saved output')
else
    legend('Output','Setpoint')
end
xlabel('Time (s)')
ylabel('Output')
grid on
hold off
```
