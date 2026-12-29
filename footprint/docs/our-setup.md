# Our own setup

Only holds on footprint's own setup (mf, wicket, signed builds).

Our server and agents' records: [the data loop](data-loop.md).
The datasets we keep: [research datasets](datasets.md).

## Install

Each commit on main is built by CI (`.mf/workflows/build.yml`) and published on mf as version
`<commit>` of the package `fp-main` (`fp`, `fp.sha256`, and `fp.sig` for signed builds), linked
against the glibc of wicket's agent image. Download and verify a build:

```sh
commit=<commit on main>
mf package download fp-main "$commit" fp -o fp
mf package download fp-main "$commit" fp.sig -o fp.sig
python3 scripts/ci/verify-release fp fp.sig --commit "$commit"
```

`scripts/ci/verify-release` works offline (Python 3 standard library only) against the pinned key
`release-signing.pub`, a copy of microforge's `deploy/release-signing.pub`; it checks the
signature, the file's sha256 and name `fp`, and the claims repo `footprint`, ref
`refs/heads/main`, environment `mf-ci` and commit. The script's docstring covers pin rotation
and why a valid signature alone is not enough: that key signs several repositories' builds, so it
does not prove the file is fp's. With a current `mf`, `mf release verify` checks the
same claims when given them (`--claim-repo footprint`, `--ref refs/heads/main`, `--environment
mf-ci`, `--commit`). CI runs `scripts/ci/test-verify-release`
in the scripts step to check the verifier.

## GitHub

main lives on our forge. mf copies it to <https://github.com/public/footprint> within about a
minute of a merge, as a fast-forward only: main only, no tags. So nobody pushes or merges on GitHub
itself, since mf couldn't copy any more.
