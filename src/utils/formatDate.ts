export function formatDateTime(isoString: string): string {
    // 把后端传来的 ISO 字符串转成浏览器原生的 Date 对象。
    const date = new Date(isoString)

    // date.getTime() 返回时间戳（毫秒数）；
    // 如果 isoString 是乱码（比如 "abc"），new Date("abc") 不会报错，而是得到一个 Invalid Date，它的 getTime() 是 NaN（Not a Number）
    // 用来判断它是不是无效日期：如果无效，就直接原样返回 isoString
    if (Number.isNaN(date.getTime())) return isoString;

    // 补零小工具 pad
    // String(n)：把数字转成字符串（比如 5 → "5"）
    // .padStart(2, '0')：如果字符串长度不足 2 位，就在开头补 '0'；够 2 位就保持不变。
    const pad = (n: number) => String(n).padStart(2, '0');

    // 取出本地时区的年、月、日、时、分、秒
    const yyyy = date.getFullYear();        // 4 位年份，例如 2026
    const MM = pad(date.getMonth() + 1);    // 月份：JS 历史坑，0 代表 1 月、11 代表 12 月，所以必须 +1
    const dd = pad(date.getDate());         // 几号（1~31）。注意：不是 getDay()，getDay() 是星期几！
    const hh = pad(date.getHours());        // 小时（0~23，24 小时制）
    const mm = pad(date.getMinutes());      // 分钟（0~59）
    const ss = pad(date.getSeconds());      // 秒（0~59）


    return `${yyyy}-${MM}-${dd} ${hh}:${mm}:${ss}`;
}