const fs = require('fs');

const generateTestFiles = () => {
    // 1. JSON Data
    const jsonData = [
        { username: "json_user_1", role: "DevOps" },
        { username: "json_user_2", role: "Auditor" }
    ];
    fs.writeFileSync('test_upload.json', JSON.stringify(jsonData, null, 2));

    // 2. CSV Data
    const csvData = "username,role\ncsv_user_1,Admin\ncsv_user_2,DevOps";
    fs.writeFileSync('test_upload.csv', csvData);

    console.log("Successfully generated test_upload.json and test_upload.csv!");
};

generateTestFiles();
