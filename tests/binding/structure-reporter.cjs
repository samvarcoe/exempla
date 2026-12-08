'use strict';

module.exports = function structureReporter(runner) {
    const tests = [];

    runner.on('test end', (test) => {
        tests.push({ file: test.file, path: test.titlePath() });
    });

    runner.on('end', () => {
        process.stdout.write(JSON.stringify(tests));
    });
};
