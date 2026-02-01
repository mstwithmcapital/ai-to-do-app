self.onmessage = function (e) {
    if (e.data === 'start') {
        setInterval(() => {
            self.postMessage('tick');
        }, 10000); // Check every 10 seconds
    }
};
