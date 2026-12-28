# Маршрутизация для России

Профили направляют через прокси домены из списка [proxy.list](rules/proxy.list) и сети Telegram. Российские ресурсы и остальной трафик по умолчанию идут напрямую. Для подключения нужен свой прокси-сервер.

## Установка

| Клиент | Профиль | Как подключить |
| --- | --- | --- |
| Clash Verge Rev | [script.js](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/mihomo/script.js) | Вставьте код в расширение Script нужной подписки. Включите режим `Rule`. |
| Karing | [diversion_rules_custom.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/karing/diversion_rules_custom.json) | Скачайте файл и [импортируйте группы](#karing). |
| NekoBox для Android | [remote.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/nekobox-android/remote.json) | Вставьте содержимое файла в `Custom config JSON` своего профиля. Нужен sing-box 1.11 или новее. |
| Shadowrocket | [remote.conf](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/shadowrocket/remote.conf) | Добавьте конфигурацию по URL, выберите сервер и режим `Config`. |
| NekoRay 4 | [remote.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/nekoray/remote.json) | Вставьте JSON в Custom Config выбранного узла sing-box, а не в Custom Routes. Выберите `Bypass` по умолчанию. |
| Throne | [Ссылка для импорта](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/throne/import.txt) | Скопируйте строку `throne://remoteroute/…` в импорт ссылок. Выберите профиль RU selective и включите автообновление профилей маршрутизации. |
| v2rayN | [routing.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/v2rayN/routing.json) | В отдельном наборе Xray укажите URL файла и импортируйте правила. Для обновления повторите импорт. Выберите `IPOnDemand` и выход по умолчанию `direct`. |

## Торренты

По умолчанию распознанные соединения идут напрямую. Пиры видят внешний IP провайдера. Блокировки и правила защиты Claude и ChatGPT имеют приоритет. Сайты трекеров в браузере остаются под обычными правилами.

| Клиент | Как выбирается маршрут |
| --- | --- |
| Clash Verge Rev | Группа Torrent по имени процесса. Выберите DIRECT, PROXY или REJECT. Для PROXY сначала выберите сервер в одноимённой группе. Нужен перехват трафика клиента и определение процессов. |
| Karing | Включите распознавание протоколов. Для группы Torrent можно выбрать выход. При импорте оставьте включёнными все восемь групп. |
| NekoBox Android | BitTorrent и имена пакетов. Для определения приложений нужен режим VPN. |
| NekoRay 4 | BitTorrent при включённом sniffing и имена процессов. Прямой выход называется bypass. |
| Throne | В подписке используется список процессов Torrent, в локальном профиле дополнительно включено распознавание протокола. |
| v2rayN с Xray | Включите sniffing. Выход меняется в правиле Torrent. Обновление подписки может сбросить выбор. |
| Shadowrocket | Группа Torrent применяется только к видимым HTTP-запросам с известным User-Agent. Соединения с пирами идут по обычным правилам с FINAL,DIRECT. |

Список приложений находится в [torrent.mjs](torrent.mjs). Правило приложения охватывает все его соединения, включая запросы к трекерам. Распознавание протокола может пропустить зашифрованные соединения. Порты сами по себе не считаются признаком BitTorrent.

## Karing

Сначала экспортируйте свои пользовательские группы, так как импорт может их заменить. В «Правилах маршрутизации» откройте редактор пользовательских групп (карандаш), выберите «Импорт» и укажите скачанный JSON. Оставьте включёнными все восемь групп.

Для **Final** выберите **Напрямую**. На главном экране выберите прокси-сервер. Проверьте загрузку удалённых списков в разделе проверки правил. Если список не загрузился, часть соединений может пойти напрямую.

## Clash Verge Rev

Скрипт заменяет группы и порядок маршрутов подписки. Сами узлы, DNS и TUN сохраняются. Для отдельного браузера скрипт добавляет HTTP-вход `127.0.0.1:17891` через `PRIVATE`. Если этот вход не нужен, вместо скрипта можно использовать [merge.yaml](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/mihomo/merge.yaml) в расширении конфигурации для подписки с собственными узлами. Не включайте оба варианта одновременно.

В разделе «Прокси» выберите сервер в обеих группах. `PROXY` обслуживает основной список, `PRIVATE` — Claude и ChatGPT. По умолчанию в обеих группах выбран `REJECT`, поэтому до выбора сервера эти подключения не работают.

Для рекламы, угроз, азартных игр и своих блокировок есть отдельные переключатели. Телеметрия Windows, Android и Apple настраивается для каждой системы отдельно. `REJECT` блокирует соединение, `PASS` передаёт его следующему правилу. Изменения действуют для новых соединений. Список азартных игр подключён только в Clash.

## Свои правила и обновления

Добавляйте домены в [block.txt](block.txt) для блокировки или в [whitelist.txt](whitelist.txt) для исключения. Указывайте по одному домену на строку без `https://` и масок. Например, исключение для `api.example.org` действует и на `cdn.api.example.org`, но не на `www.example.org`. Маршрут при этом не меняется.

[GitHub Actions](https://github.com/pastesolutions/ru-routing-rules/actions/workflows/check.yml) пересобирает списки ежедневно в 04:21 UTC. Удалённые списки обновляются отдельно от серверов. При изменении порядка правил или исключений обновите само расширение или профиль. В Throne это делает подписка на маршруты. В v2rayN обновление вручную.

Списки составлены по данным [ITDog](https://github.com/itdoginfo/allow-domains), RunetFreedom ([домены](https://github.com/runetfreedom/russia-blocked-geosite), [IP-сети](https://github.com/runetfreedom/russia-blocked-geoip)), [Public Suffix List](https://publicsuffix.org/list/) и [HaGeZi](https://github.com/hagezi/dns-blocklists) ([GPLv3](LICENSE-HaGeZi)).
