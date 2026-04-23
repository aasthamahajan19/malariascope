---
title: MalariaScope
emoji: 🔬
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# MalariaScope — AI Cell Diagnosis System

A premium Deep Learning dashboard for detecting malaria parasites in blood smear images.

## Deployment Info
This project is containerized using Docker and runs a Flask API serving a custom HTML/JS frontend.

### How to use:
1. Upload a blood cell image.
2. The CNN model classifies it as **Infected** or **Healthy**.
3. View real-time accuracy and loss metrics from the training history.
