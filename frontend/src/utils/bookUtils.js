const BIBLE_BOOKS_AUTHORS = {
    "GEN": "Moses", "EXO": "Moses", "LEV": "Moses", "NUM": "Moses", "DEU": "Moses",
    "JOS": "Joshua", "JDG": "Samuel", "RUT": "Samuel", "1SA": "Samuel", "2SA": "Samuel",
    "1KI": "Jeremiah", "2KI": "Jeremiah", "1CH": "Ezra", "2CH": "Ezra", "EZR": "Ezra", "NEH": "Ezra",
    "EST": "Unknown", "JOB": "Unknown", "PSA": "David", "PRO": "Solomon", "ECC": "Solomon", "SOS": "Solomon",
    "ISA": "Isaiah", "JER": "Jeremiah", "LAM": "Jeremiah", "EZE": "Ezekiel", "DAN": "Daniel",
    "HOS": "Hosea", "JOE": "Joel", "AMO": "Amos", "OBA": "Obadiah", "JON": "Jonah",
    "MIC": "Micah", "NAH": "Nahum", "HAB": "Habakkuk", "ZEP": "Zephaniah", "HAG": "Haggai",
    "ZEC": "Zechariah", "MAL": "Malachi",
    "MAT": "Matthew", "MAR": "Mark", "LUK": "Luke", "JOH": "John", "ACT": "Luke",
    "ROM": "Paul", "1CO": "Paul", "2CO": "Paul", "GAL": "Paul", "EPH": "Paul",
    "PHP": "Paul", "COL": "Paul", "1TH": "Paul", "2TH": "Paul", "1TI": "Paul",
    "2TI": "Paul", "TIT": "Paul", "PHM": "Paul", "HEB": "Unknown", "JAM": "James",
    "1PE": "Peter", "2PE": "Peter", "1JN": "John", "2JN": "John", "3JN": "John",
    "JUD": "Jude", "REV": "John"
};

const BIBLE_BOOKS_ALIASES = {
    "GENESIS": "GEN", "EXODUS": "EXO", "LEVITICUS": "LEV", "NUMBERS": "NUM", "DEUTERONOMY": "DEU",
    "JOSHUA": "JOS", "JUDGES": "JDG", "RUTH": "RUT", "1SAMUEL": "1SA", "2SAMUEL": "2SA",
    "1KINGS": "1KI", "2KINGS": "2KI", "1CHRONICLES": "1CH", "2CHRONICLES": "2CH",
    "EZRA": "EZR", "NEHEMIAH": "NEH", "ESTHER": "EST", "JOB": "JOB", "PSALMS": "PSA", "PSALM": "PSA",
    "PROVERBS": "PRO", "ECCLESIASTES": "ECC", "SONGOFSOLOMON": "SOS", "ISAIAH": "ISA",
    "JEREMIAH": "JER", "LAMENTATIONS": "LAM", "EZEKIEL": "EZE", "DANIEL": "DAN",
    "HOSEA": "HOS", "JOEL": "JOE", "AMOS": "AMO", "OBADIAH": "OBA", "JONAH": "JON",
    "MICAH": "MIC", "NAHUM": "NAH", "HABAKKUK": "HAB", "ZEPHANIAH": "ZEP", "HAGGAI": "HAG",
    "ZECHARIAH": "ZEC", "MALACHI": "MAL",
    "MATTHEW": "MAT", "MARK": "MAR", "LUKE": "LUK", "JOHN": "JOH", "ACTS": "ACT",
    "ROMANS": "ROM", "1CORINTHIANS": "1CO", "2CORINTHIANS": "2CO", "GALATIANS": "GAL",
    "EPHESIANS": "EPH", "PHILIPPIANS": "PHP", "COLOSSIANS": "COL", "1THESSALONIANS": "1TH",
    "2THESSALONIANS": "2TH", "1TIMOTHY": "1TI", "2TIMOTHY": "2TI", "TITUS": "TIT",
    "PHILEMON": "PHM", "HEBREWS": "HEB", "JAMES": "JAM", "1PETER": "1PE", "2PETER": "2PE",
    "1JOHN": "1JN", "2JOHN": "2JN", "3JOHN": "3JN", "JUDE": "JUD", "REVELATION": "REV"
};

export const extractBooksAndAuthors = (inputData) => {
    if (!inputData) return { bks: '6 6', art: '4 0 +' };

    const uniqueBooks = new Set();

    const extractStrings = (obj) => {
        if (typeof obj === 'string') {
            const words = obj.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').split(/\s+/);
            for (const word of words) {
                if (!word) continue;
                if (BIBLE_BOOKS_AUTHORS[word]) {
                    uniqueBooks.add(word);
                } else if (BIBLE_BOOKS_ALIASES[word]) {
                    uniqueBooks.add(BIBLE_BOOKS_ALIASES[word]);
                } else {
                    for (const alias in BIBLE_BOOKS_ALIASES) {
                        if (word === alias) {
                            uniqueBooks.add(BIBLE_BOOKS_ALIASES[alias]);
                            break;
                        }
                    }
                }
            }
        } else if (Array.isArray(obj)) {
            obj.forEach(item => extractStrings(item));
        } else if (typeof obj === 'object' && obj !== null) {
            for (const key in obj) {
                // Ignore keys that are unlikely to contain book info to speed up
                if (key.includes('time') || key.includes('verse') || key.includes('chap') || key === 'id' || key === 'day') continue;
                extractStrings(obj[key]);
            }
        }
    };

    extractStrings(inputData);

    if (uniqueBooks.size === 0) {
        return { bks: '6 6', art: '4 0 +' };
    }

    const uniqueAuthors = new Set();
    let hasUnknown = false;

    uniqueBooks.forEach(bk => {
        const author = BIBLE_BOOKS_AUTHORS[bk];
        if (!author || author === "Unknown") {
            hasUnknown = true;
        } else {
            uniqueAuthors.add(author);
        }
    });

    const bksStr = uniqueBooks.size.toString().split('').join(' ');
    
    let artStr = uniqueAuthors.size.toString().split('').join(' ');
    if (hasUnknown) {
        artStr += ' +';
    }

    return { bks: bksStr, art: artStr };
};

export const countActualBooks = (inputStr) => {
    if (!inputStr) return '';
    const str = String(inputStr).trim();
    if (str === '0' || str === '-') return '';

    const uniqueBooks = new Set();
    const words = str.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').split(/\s+/);
    
    let recognizedAny = false;
    for (const word of words) {
        if (!word) continue;
        if (BIBLE_BOOKS_AUTHORS[word]) {
            uniqueBooks.add(word);
            recognizedAny = true;
        } else if (BIBLE_BOOKS_ALIASES[word]) {
            uniqueBooks.add(BIBLE_BOOKS_ALIASES[word]);
            recognizedAny = true;
        } else {
            for (const alias in BIBLE_BOOKS_ALIASES) {
                if (word === alias) {
                    uniqueBooks.add(BIBLE_BOOKS_ALIASES[alias]);
                    recognizedAny = true;
                    break;
                }
            }
        }
    }

    if (recognizedAny) {
        return uniqueBooks.size.toString();
    }

    if (!isNaN(parseInt(str))) {
        return parseInt(str).toString();
    }
    
    return '';
};

export const parseArtToMinutes = (raw) => {
    if (raw === null || raw === undefined || raw === '') return 0;
    if (typeof raw === 'number' && !isNaN(raw)) return raw;

    const str = String(raw).trim();
    if (!str) return 0;

    // Match formats like "3 Hr 11 Min", "3Hr 11Min", "3h 11m", "3 hrs 11 mins", "3H.11M"
    const hrMinMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:hrs?|h)\b(?:\s*[:.\-]?\s*(\d+(?:\.\d+)?)\s*(?:mins?|m)?)?/i);
    if (hrMinMatch) {
        const hrs = parseFloat(hrMinMatch[1]) || 0;
        const mins = parseFloat(hrMinMatch[2]) || 0;
        return Math.round((hrs * 60 + mins) * 100) / 100;
    }

    // Match formats like "3:11" (H:MM)
    const colonMatch = str.match(/^(\d+)\s*:\s*(\d+)$/);
    if (colonMatch) {
        return (parseInt(colonMatch[1], 10) || 0) * 60 + (parseInt(colonMatch[2], 10) || 0);
    }

    // Match formats like "55 Min", "55m", "55 mins"
    const minOnlyMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:mins?|m)\b/i);
    if (minOnlyMatch) {
        return parseFloat(minOnlyMatch[1]) || 0;
    }

    const num = parseFloat(str);
    return isNaN(num) ? 0 : num;
};

export const formatArtHrMin = (totalMins) => {
    const mins = Math.max(0, Math.round(Number(totalMins) || 0));
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    if (hrs > 0 && rem > 0) return `${hrs}Hr ${rem}Min`;
    if (hrs > 0) return `${hrs}Hr`;
    return `${rem}Min`;
};

export const formatBookHoverTooltip = (book, chaptersDB = [], overrides = {}) => {
    const rawName = (overrides.name || book?.name || '').trim();
    if (!rawName) return '';
    const bookName = rawName.toUpperCase() === 'JUDGUS' ? 'JUDGES' : rawName.toUpperCase();

    const bChaps = book && Array.isArray(chaptersDB)
        ? chaptersDB.filter(c => c.book_id === book.id)
        : [];

    const chpCount = Number(book?.total_chapters) || bChaps.length || Number(overrides.chapters) || 0;
    const sumChVerses = bChaps.reduce((s, c) => s + (Number(c.verse_count) || 0), 0);
    const vrsCount = Number(book?.total_verses) || sumChVerses || Number(overrides.verses) || 0;

    const category = (book?.category || overrides.category || '').trim().toUpperCase();

    const sumChArt = bChaps.reduce((s, c) => s + parseArtToMinutes(c.art), 0);
    const bookArtRaw = parseArtToMinutes(book?.total_art);

    let artMins = 0;
    if (bookArtRaw > 0) {
        if (sumChArt >= 30 && bookArtRaw < 10 && chpCount >= 10) {
            // Handle legacy truncated Excel hours (e.g. "3 Hr 11 Min" parsed as 3)
            artMins = sumChArt;
        } else if (sumChArt === 0 && bookArtRaw < 10 && chpCount >= 18) {
            artMins = bookArtRaw * 60;
        } else {
            artMins = bookArtRaw;
        }
    } else {
        artMins = sumChArt || parseArtToMinutes(overrides.art) || 0;
    }

    const lines = [`${bookName} ${chpCount}CHP  ${vrsCount}VRS`];
    if (category) {
        lines.push(category);
    }
    lines.push(`ART ${formatArtHrMin(artMins)}`);
    return lines.join('\n');
};
