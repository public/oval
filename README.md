# oval

oval is how one person runs several software projects with coding agents. Each project has a
**coordinator** agent. It plans the work with the person, orders the issues, and starts a **developer**
agent for each stream of work. Developers write the code and get it reviewed and merged. This repository
holds what these agents are made of: the image they run in, the instructions for each role, and the
manifests that start them.

It is the real setup of one installation, published to read and borrow from, not a product. It needs
[wicket](https://github.com/public/wicket), the sandbox the agents run in, which isn't public yet, and
[microforge](https://github.com/public/microforge), the git forge. Names such as `home1.local` and the
author's address in the coordinator template are ours: put in your own.

## What is here

- [`skills`](skills/README.md): how the agents work, one folder for each role. This is the part most useful
  elsewhere, above all the [coordinator's](skills/coordinator/SKILL.md) rules for ordering work by value, urgency and
  size. It names nothing of our installation and is meant to become a repository of its own.
- [`deploy`](deploy/README.md): what runs on our installation: the manifests that start the agents, the image they run
  in, and the programs beside them.
- [`PORTFOLIO.md`](PORTFOLIO.md): how the operator weighs the projects against each other. The portfolio manager recommends by it.
- [`OVAL.md`](OVAL.md): what this project is for. Every project has one: the coordinator decides by it what is worth doing.
- [`docs/roles.md`](docs/roles.md): what each role may do, what enforces it and what doesn't.

## Licence

MIT, see [LICENSE](LICENSE). The image installs other projects' packages under their own licences.
