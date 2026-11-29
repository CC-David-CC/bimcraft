# Where BimCraft's code comes from

BimCraft is our own code, under the Apache License 2.0. We do not copy code from other projects. Where one of our files
follows another project's published algorithm closely, its SPDX line names both licenses and THIRD_PARTY.md credits
it. The libraries BimCraft uses are listed, with their licenses, in THIRD_PARTY.md; all of them are permissive.

## How copyleft tools are used

Some programs under the GPL, LGPL or MPL are useful references: they read the same file formats. We use them **only
as black boxes in our tests**: we run them on files and compare what they report with what our code reads or
writes. They are never shipped in this repository or in any edition, never linked into the app, and their source
code is never read or copied. When the specification is wrong or silent, the answer is found by experiment on real
files and written down in a comment ("Spec gap: …").

## Our engines

### DWG (cc-dwg, `dwg/`)

Our own DWG reader and writer, written clean-room from the Open Design Alliance's published *Open Design Specification for .dwg files*,
version 5.4.1. The files that decode or encode the format name the chapters they follow. Test oracles, run as programs only: LibreDWG's `dwgread` and
`dwg2dxf` (GPL-3.0), libdxfrw's `dwg2dxf` (GPL-2.0), the ODA File Converter, and ezdxf (MIT) to read their DXF output. Comments
that name one of them record what it reported when it read a file, nothing more.

### DXF

Read and written by our own code from Autodesk's published DXF reference (group codes). ezdxf (MIT) checks our
files in the tests.

### Revit files (`rvt-reader.js`)

The container is read from Microsoft's published *[MS-CFB] Compound File Binary File Format* specification; the
few streams shown (file information, project information, preview, links) are read as the files store them. Model
geometry is not read.

### IFC (cc-ifc, `ifc/`)

Our own IFC engine, written from ISO 10303-21 (STEP physical files) and the buildingSMART IFC2X3, IFC4 and IFC4X3
schemas. web-ifc (MPL-2.0) is used only as a test oracle (counts, bounding boxes, volumes), never shipped.

### BCF

Written from buildingSMART's BCF 2.1 specification; the tests validate every file against its published XML schemas.

### 3D kernel (`m3d/`)

ModelCraft's own geometry kernel, shared as an identical copy by the apps that have a 3D view.

## WebOS browser fork

WebOS Building Modeler is based on BimCraft commit `79b603f6683f2f000b9e8346c1fc92cf466ab01d`.
The WebOS changes provide the Files adapter, scoped browser storage, fork artwork and display text, and offline packaging checks.
The original browser recipe references several shell inputs omitted from that source commit.
The restored language bootstrap and Bootstrap Icons 1.13.2 stylesheet, fonts and notices come from the [BimCraft 0.11.0 browser edition](https://github.com/getcadcraft/bimcraft/releases/tag/bimcraft-v0.11.0).
Its ZIP SHA-256 is `5430bea9cd230633c77adb4ab559ba32b43ab77bad341adaced0563c75f2f3bf`.
The Apache-2.0 Duncan layout is pinned separately at SHA-256 `49c7380cd354ca9fa941276498abaa2ed471d1ae8a0f0457408330d64ee583d9` from the [upstream workspace catalog](https://getcadcraft.com/assets/workspaces/duncan.ccworkspace.json).
The remaining application libraries use the exact versions and file digests in `devshell/vendor.json`.
