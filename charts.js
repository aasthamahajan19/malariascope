async function initCharts() {
    try {
        const response = await fetch('history.json');
        if (!response.ok) throw new Error('History data not found');
        const data = await response.json();

        const labels = data.accuracy.map((_, i) => `Epoch ${i + 1}`);

        // --- UPDATE DYNAMIC TILES (All 4 metrics for clarity) ---
        const trainAccTile = document.getElementById('train-acc-tile');
        const valAccTile = document.getElementById('val-acc-tile');
        const trainLossTile = document.getElementById('train-loss-tile');
        const valLossTile = document.getElementById('val-loss-tile');
        
        if (trainAccTile && data.accuracy) {
            const finalTrainAcc = data.accuracy[data.accuracy.length - 1];
            trainAccTile.textContent = (finalTrainAcc * 100).toFixed(2) + '%';
        }
        
        if (valAccTile && data.val_accuracy) {
            const finalValAcc = data.val_accuracy[data.val_accuracy.length - 1];
            valAccTile.textContent = (finalValAcc * 100).toFixed(2) + '%';
        }

        if (trainLossTile && data.loss) {
            const finalTrainLoss = data.loss[data.loss.length - 1];
            trainLossTile.textContent = finalTrainLoss.toFixed(4);
        }
        
        if (valLossTile && data.val_loss) {
            const finalValLoss = data.val_loss[data.val_loss.length - 1];
            valLossTile.textContent = finalValLoss.toFixed(4);
        }

        // --- ACCURACY CHART ---
        const accCtx = document.getElementById('accuracyChart');
        if (accCtx) {
            new Chart(accCtx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Train Accuracy',
                            data: data.accuracy,
                            borderColor: '#00ff6a',
                            backgroundColor: 'rgba(0, 255, 106, 0.1)',
                            borderWidth: 2,
                            tension: 0.3,
                            fill: true
                        },
                        {
                            label: 'Val Accuracy',
                            data: data.val_accuracy,
                            borderColor: '#ffb830',
                            borderWidth: 2,
                            tension: 0.3,
                            fill: false
                        }
                    ]
                },
                options: getChartOptions('Accuracy %')
            });
        }

        // --- LOSS CHART ---
        const lossCtx = document.getElementById('lossChart');
        if (lossCtx) {
            new Chart(lossCtx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Train Loss',
                            data: data.loss,
                            borderColor: '#ff4060',
                            backgroundColor: 'rgba(255, 64, 96, 0.1)',
                            borderWidth: 2,
                            tension: 0.3,
                            fill: true
                        },
                        {
                            label: 'Val Loss',
                            data: data.val_loss,
                            borderColor: '#ffffff',
                            borderWidth: 2,
                            tension: 0.3,
                            fill: false
                        }
                    ]
                },
                options: getChartOptions('Loss Value')
            });
        }

    } catch (err) {
        console.error('Chart Init Error:', err);
    }
}

function getChartOptions(yLabel) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: { color: '#4a6e55', font: { family: 'DM Mono', size: 10 } }
            }
        },
        scales: {
            y: {
                grid: { color: 'rgba(26, 58, 34, 0.3)' },
                ticks: { color: '#4a6e55' },
                title: { display: true, text: yLabel, color: '#4a6e55' }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#4a6e55' }
            }
        }
    };
}

initCharts();