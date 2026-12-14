# Changelog

All notable changes to Marnova are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- **Printable PDFs.** The orders recap, the analytics reports and the A5 documents (invoices, quotes, delivery notes) are now designed to be printed. Text is black and larger, in the Atkinson Hyperlegible font (Noto Sans Arabic for Arabic). Every table has a dark grid, so each row can be followed across the page, and its header repeats on each new page. The picking list ("Articles à collecter") has a tick box on each line. The recap header shows "Commandes 12" instead of "N° 12", because that number is a count of orders. In reports, Arabic product names now keep their words and numbers in the right order. Cached PDFs are regenerated (cache key `v7`).
- **Colours for categories and brands without an image.** In the POS filter rails, the Categories list and the Brands cards, a category or brand with no image now shows its initials on a colour from a 12-colour palette. Each item keeps the same colour on every screen. Items that have an image are unchanged.
