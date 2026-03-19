const mysql = require("mysql2");
const dbConfig = require("../config/config");

const Account = {};

Account.dbConnect = () => {
    return mysql.createConnection({
        host: dbConfig.APP_DB_HOST,
        user: dbConfig.APP_DB_USER,
        password: dbConfig.APP_DB_PASSWORD,
        database: dbConfig.APP_DB_NAME
    });
};

Account.login = (username, password, result) => {
    const dbConn = Account.dbConnect();

    dbConn.query(
        "SELECT id, username FROM accounts WHERE username = ? AND password = ? LIMIT 1",
        [username, password],
        (err, res) => {
            dbConn.end();

            if (err) {
                result(err, null);
                return;
            }

            if (!res.length) {
                result(null, null);
                return;
            }

            result(null, res[0]);
        }
    );
};

module.exports = Account;
