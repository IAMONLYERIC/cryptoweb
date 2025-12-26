/**
 * 神秘加密器 - 核心加解密逻辑
 * 使用简单的十六进制编码，只需16个符号映射
 */

// ==================== 字符映射表 ====================

// 十六进制字符集 (16个字符)
const HEX_CHARS = '0123456789abcdef';

// 火星文字符映射 (16个字符)
const MARS_CHARS = ['ꋬ', 'ꌦ', 'ꏂ', 'ꄲ', 'ꏹ', 'ꒆ', 'ꁅ', 'ꍩ', 'ꀤ', 'ꀭ', 'ꀘ', 'ꒉ', 'ꂵ', 'ꋊ', 'ꂦ', 'ꉣ'];

// 花朵符号映射 (16个字符)
const FLOWER_CHARS = ['🌸', '🌺', '🌻', '🌼', '🌷', '🌹', '💐', '🏵', '🌾', '🌿', '☘', '🍀', '🍁', '🍂', '🍃', '🌱'];

// 可爱表情映射 (16个字符)
const EMOJI_CHARS = ['😀', '😁', '😂', '🤣', '😃', '😄', '😅', '😆', '😉', '😊', '😋', '😎', '😍', '😘', '🥰', '😗'];

// 星空符号映射 (16个字符)
const STAR_CHARS = ['★', '☆', '✦', '✧', '✩', '✪', '✫', '✬', '✭', '✮', '✯', '✰', '⭐', '🌟', '💫', '✨'];

// 爱心符号映射 (16个字符)
const HEART_CHARS = ['❤', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💕', '💞', '💓', '💗', '💖', '💘', '💝'];

// 字符映射表索引
const CHAR_MAPS = {
    mars: MARS_CHARS,
    flower: FLOWER_CHARS,
    emoji: EMOJI_CHARS,
    star: STAR_CHARS,
    heart: HEART_CHARS
};

// ==================== 工具函数 ====================

/**
 * 将十六进制字符串转换为特殊字符
 */
function encodeToSpecialChars(hexStr, style) {
    if (style === 'normal') return hexStr;

    const charMap = CHAR_MAPS[style];
    if (!charMap) return hexStr;

    let result = '';
    for (let char of hexStr.toLowerCase()) {
        const index = HEX_CHARS.indexOf(char);
        if (index !== -1) {
            result += charMap[index];
        } else {
            result += char;
        }
    }
    return result;
}

/**
 * 将特殊字符还原为十六进制字符串
 */
function decodeFromSpecialChars(encodedStr, style) {
    if (style === 'normal') return encodedStr;

    const charMap = CHAR_MAPS[style];
    if (!charMap) return encodedStr;

    let result = '';
    const chars = Array.from(encodedStr);

    for (let char of chars) {
        const index = charMap.indexOf(char);
        if (index !== -1) {
            result += HEX_CHARS[index];
        } else {
            result += char;
        }
    }
    return result;
}

/**
 * 检测输入文本使用的字符风格
 */
function detectStyle(text) {
    const chars = Array.from(text);

    for (const [styleName, charMap] of Object.entries(CHAR_MAPS)) {
        let matchCount = 0;
        for (let char of chars) {
            if (charMap.includes(char)) {
                matchCount++;
            }
        }
        if (matchCount > chars.length * 0.3) {
            return styleName;
        }
    }

    return 'normal';
}

// ==================== 加解密核心函数 ====================

/**
 * AES 加密
 */
function encrypt(text, password, algorithm, style) {
    if (!text) return '';

    password = password || '123';
    const keySize = algorithm === 'AES-256' ? 256 / 32 : 128 / 32;

    // 生成密钥
    const key = CryptoJS.PBKDF2(password, CryptoJS.enc.Utf8.parse('CryptoSalt'), {
        keySize: keySize,
        iterations: 1000
    });

    // 生成随机 IV (8字节 = 16个十六进制字符)
    const iv = CryptoJS.lib.WordArray.random(8);

    // 加密
    const encrypted = CryptoJS.AES.encrypt(text, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });

    // 将 IV 和密文组合成十六进制（IV固定16个字符，无需分隔符）
    const result = iv.toString(CryptoJS.enc.Hex) + encrypted.ciphertext.toString(CryptoJS.enc.Hex);

    // 转换为特殊字符
    return encodeToSpecialChars(result, style);
}

/**
 * AES 解密
 */
function decrypt(encryptedText, password, algorithm) {
    if (!encryptedText) return '';

    try {
        password = password || '123';

        // 检测并还原字符风格
        const detectedStyle = detectStyle(encryptedText);
        let hexText = decodeFromSpecialChars(encryptedText, detectedStyle);

        // 分离 IV 和密文 (IV 是 16 个十六进制字符 = 8字节)
        const ivHex = hexText.substring(0, 16);
        const cipherHex = hexText.substring(16);

        const keySize = algorithm === 'AES-256' ? 256 / 32 : 128 / 32;

        // 生成密钥
        const key = CryptoJS.PBKDF2(password, CryptoJS.enc.Utf8.parse('CryptoSalt'), {
            keySize: keySize,
            iterations: 1000
        });

        // 解析 IV 和密文
        const iv = CryptoJS.enc.Hex.parse(ivHex);
        const ciphertext = CryptoJS.enc.Hex.parse(cipherHex);

        // 创建 CipherParams 对象
        const cipherParams = CryptoJS.lib.CipherParams.create({
            ciphertext: ciphertext
        });

        // 解密
        const decrypted = CryptoJS.AES.decrypt(cipherParams, key, {
            iv: iv,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        });

        const result = decrypted.toString(CryptoJS.enc.Utf8);
        if (!result) {
            return '❌ 解密失败！请检查密码是否正确。';
        }
        return result;
    } catch (error) {
        console.error('解密失败:', error);
        return '❌ 解密失败！请检查密码是否正确或文本是否完整。';
    }
}

// ==================== UI 交互逻辑 ====================

let currentMode = 'encrypt';
const elements = {};

function initElements() {
    elements.inputText = document.getElementById('inputText');
    elements.outputText = document.getElementById('outputText');
    elements.password = document.getElementById('password');
    elements.algorithm = document.getElementById('algorithm');
    elements.outputStyle = document.getElementById('outputStyle');
    elements.encryptModeBtn = document.getElementById('encryptModeBtn');
    elements.decryptModeBtn = document.getElementById('decryptModeBtn');
    elements.modeSlider = document.getElementById('modeSlider');
    elements.processBtn = document.getElementById('processBtn');
    elements.clearBtn = document.getElementById('clearBtn');
    elements.swapBtn = document.getElementById('swapBtn');
    elements.copyBtn = document.getElementById('copyBtn');
    elements.togglePassword = document.getElementById('togglePassword');
    elements.inputLabel = document.getElementById('inputLabel');
    elements.outputLabel = document.getElementById('outputLabel');
    elements.btnText = document.getElementById('btnText');
    elements.btnIcon = document.getElementById('btnIcon');
    elements.charCount = document.getElementById('charCount');
    elements.copyToast = document.getElementById('copyToast');
    elements.outputSection = document.getElementById('outputSection');
    elements.styleSettingItem = document.getElementById('styleSettingItem');
}

function switchMode(mode) {
    currentMode = mode;
    if (mode === 'encrypt') {
        elements.encryptModeBtn.classList.add('active');
        elements.decryptModeBtn.classList.remove('active');
        elements.modeSlider.classList.remove('decrypt');
        elements.inputLabel.textContent = '输入要加密的文本';
        elements.outputLabel.textContent = '🎉 加密结果';
        elements.btnText.textContent = '立即加密';
        elements.btnIcon.textContent = '🔒';
        elements.styleSettingItem.style.display = 'flex';
    } else {
        elements.encryptModeBtn.classList.remove('active');
        elements.decryptModeBtn.classList.add('active');
        elements.modeSlider.classList.add('decrypt');
        elements.inputLabel.textContent = '输入要解密的文本';
        elements.outputLabel.textContent = '🔓 解密结果';
        elements.btnText.textContent = '立即解密';
        elements.btnIcon.textContent = '🔓';
        elements.styleSettingItem.style.display = 'none';
    }
    elements.outputText.innerHTML = '<span class="placeholder-text">点击上方按钮开始' + (mode === 'encrypt' ? '加密' : '解密') + '...</span>';
    elements.outputText.classList.remove('has-content');
}

function process() {
    const text = elements.inputText.value;
    const password = elements.password.value;
    const algorithm = elements.algorithm.value;
    const style = elements.outputStyle.value;

    if (!text.trim()) {
        showToast('请输入文本内容！', 'warning');
        elements.inputText.focus();
        return;
    }

    let result;
    if (currentMode === 'encrypt') {
        result = encrypt(text, password, algorithm, style);
    } else {
        result = decrypt(text, password, algorithm);
    }

    elements.outputText.textContent = result;
    elements.outputText.classList.add('has-content');
    elements.outputSection.style.animation = 'none';
    elements.outputSection.offsetHeight;
    elements.outputSection.style.animation = 'fadeInUp 0.3s ease';
}

function clearAll() {
    elements.inputText.value = '';
    elements.outputText.innerHTML = '<span class="placeholder-text">点击上方按钮开始' + (currentMode === 'encrypt' ? '加密' : '解密') + '...</span>';
    elements.outputText.classList.remove('has-content');
    updateCharCount();
}

function swapContent() {
    const inputValue = elements.inputText.value;
    const outputValue = elements.outputText.textContent;
    if (outputValue.startsWith('点击上方按钮') || outputValue.startsWith('❌')) return;

    elements.inputText.value = outputValue;
    elements.outputText.textContent = inputValue || '';
    if (inputValue) {
        elements.outputText.classList.add('has-content');
    } else {
        elements.outputText.innerHTML = '<span class="placeholder-text">点击上方按钮开始' + (currentMode === 'encrypt' ? '加密' : '解密') + '...</span>';
        elements.outputText.classList.remove('has-content');
    }
    updateCharCount();
    switchMode(currentMode === 'encrypt' ? 'decrypt' : 'encrypt');
}

async function copyToClipboard() {
    const text = elements.outputText.textContent;
    if (!text || text.startsWith('点击上方按钮') || text.startsWith('❌')) {
        showToast('没有可复制的内容！', 'warning');
        return;
    }
    try {
        await navigator.clipboard.writeText(text);
        showCopyToast();
    } catch (err) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showCopyToast();
    }
}

function showCopyToast() {
    elements.copyToast.classList.add('show');
    setTimeout(() => elements.copyToast.classList.remove('show'), 2000);
}

function togglePasswordVisibility() {
    const type = elements.password.type;
    elements.password.type = type === 'password' ? 'text' : 'password';
    elements.togglePassword.textContent = type === 'password' ? '🙈' : '👁️';
}

function updateCharCount() {
    elements.charCount.textContent = `${elements.inputText.value.length} 字符`;
}

function showToast(message, type) {
    if (type === 'warning') alert(message);
}

function createParticles() {
    const particlesContainer = document.getElementById('particles');
    for (let i = 0; i < 50; i++) {
        const particle = document.createElement('div');
        particle.style.cssText = `
            position: absolute;
            width: ${Math.random() * 4 + 1}px;
            height: ${Math.random() * 4 + 1}px;
            background: rgba(99, 102, 241, ${Math.random() * 0.5 + 0.2});
            border-radius: 50%;
            left: ${Math.random() * 100}%;
            top: ${Math.random() * 100}%;
            animation: float ${Math.random() * 10 + 10}s linear infinite;
            opacity: ${Math.random() * 0.5 + 0.3};
        `;
        particlesContainer.appendChild(particle);
    }
    const style = document.createElement('style');
    style.textContent = `
        @keyframes float {
            0%, 100% { transform: translateY(0) translateX(0); }
            25% { transform: translateY(-20px) translateX(10px); }
            50% { transform: translateY(-10px) translateX(-10px); }
            75% { transform: translateY(-30px) translateX(5px); }
        }
    `;
    document.head.appendChild(style);
}

document.addEventListener('DOMContentLoaded', () => {
    initElements();
    createParticles();
    elements.encryptModeBtn.addEventListener('click', () => switchMode('encrypt'));
    elements.decryptModeBtn.addEventListener('click', () => switchMode('decrypt'));
    elements.processBtn.addEventListener('click', process);
    elements.clearBtn.addEventListener('click', clearAll);
    elements.swapBtn.addEventListener('click', swapContent);
    elements.copyBtn.addEventListener('click', copyToClipboard);
    elements.togglePassword.addEventListener('click', togglePasswordVisibility);
    elements.inputText.addEventListener('input', updateCharCount);
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); process(); }
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') { e.preventDefault(); copyToClipboard(); }
    });
});
