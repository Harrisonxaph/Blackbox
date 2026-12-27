"""Reproduce the robot arm training recordings on CPU."""
import json
import math
from pathlib import Path

import torch
from torch import nn

SEED = 41
TRAIN = [0., .25, .5, .75, 1.]
VALID = [.125, .375, .625, .875]
RATES = [.01, .1, 1.5, 3e38]


def scalar(weight, target, rate):
    w = torch.tensor(weight, dtype=torch.float64, requires_grad=True)
    opt = torch.optim.SGD([w], lr=rate, foreach=False)
    loss = (w - target) ** 2
    loss.backward()
    gradient = w.grad.item()
    opt.step()
    return dict(weight=weight, target=target, rate=rate, loss=loss.item(),
                gradient=gradient, broken=weight + rate * gradient, updated=w.item())


def record(rate, steps=12):
    if not math.isfinite(rate) or rate <= 0:
        raise ValueError("A finite positive learning rate is required")
    torch.manual_seed(SEED)
    net = nn.Sequential(nn.Linear(1, 3), nn.ReLU(), nn.Linear(3, 1))
    with torch.no_grad():
        net[0].weight.uniform_(.3, .7)
        net[0].bias.copy_(torch.tensor([.1, .2, -1.]))
        net[2].weight.fill_(.25)
        net[2].bias.zero_()
    opt = torch.optim.SGD(net.parameters(), lr=rate, foreach=False)
    x = torch.tensor(TRAIN).reshape(-1, 1)
    v = torch.tensor(VALID).reshape(-1, 1)
    frames = []
    result = dict(rate=rate, frames=frames, stop=None)
    for step in range(steps + 1):
        opt.zero_grad()
        hidden = net[:2](x)
        loss = ((net[2](hidden) - 2*x)**2).mean()
        with torch.no_grad():
            validation = ((net(v) - 2*v)**2).mean()
        if not torch.isfinite(loss) or not torch.isfinite(validation):
            result["stop"] = f"Nonfinite loss at step {step}"
            break
        loss.backward()
        grads = torch.cat([p.grad.flatten() for p in net.parameters()])
        if not torch.isfinite(grads).all():
            result["stop"] = f"Nonfinite gradient at step {step}"
            break
        frames.append(dict(train=loss.item(), valid=validation.item(),
                           peak=grads.abs().max().item(),
                           active=(hidden > 0).sum(0).tolist(),
                           slopes=net[0].weight.grad.flatten().tolist()))
        if step == steps:
            break
        if not all(torch.isfinite(p - rate*p.grad).all() for p in net.parameters()):
            result["stop"] = f"Nonfinite proposed update at step {step + 1}"
            break
        opt.step()
    return result


def generate():
    return dict(seed=SEED, version=str(torch.__version__), train=TRAIN, valid=VALID,
                checks=[scalar(*args) for args in [(1., 3., .25), (4., 1., .1),
                                                     (2., 2., .25), (-2., 0., .05)]],
                runs=[record(rate) for rate in RATES])


if __name__ == "__main__":
    Path("public/brain.json").write_text(json.dumps(generate(), allow_nan=False) + "\n")
