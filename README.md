# Маршрутизация для России

Профили направляют через прокси домены из списка [proxy.list](rules/proxy.list) и сети Telegram. Российские ресурсы и остальной трафик по умолчанию идут напрямую. Для подключения нужен свой прокси-сервер.

## Установка

| Клиент | Профиль | Как подключить |
| --- | --- | --- |
| Clash Verge Rev | [http.yaml](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/mihomo/http.yaml) | Скопируйте раздел `proxies` из своего конфига в локальную копию файла. Включите режим `Rule`. |
| Karing | [diversion_rules_custom.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/karing/diversion_rules_custom.json) | Скачайте файл и [импортируйте группы](#karing). |
| NekoBox для Android | [remote.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/nekobox-android/remote.json) | Вставьте содержимое файла в `Custom config JSON` своего профиля. Нужен sing-box 1.11 или новее. |
| Shadowrocket | [remote.conf](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/shadowrocket/remote.conf) | Импортируйте конфигурацию, выберите сервер и режим `Config`. |
| NekoRay 4 | [custom-routes.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/nekoray/custom-routes.json) | Вставьте JSON в `Custom Routes`. Для выхода по умолчанию выберите `Bypass`. |
| Throne | [profile.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/throne/profile.json) | В разделе «Маршрутизация» импортируйте JSON из буфера обмена и выберите новый профиль. |
| v2rayN | [routing.json](https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/clients/v2rayN/routing.json) | Импортируйте правила в отдельный набор Xray. Выберите `IPOnDemand` и выход по умолчанию `direct`. |

## Karing

Сначала экспортируйте свои пользовательские группы, так как импорт может их заменить. В «Правилах маршрутизации» откройте редактор пользовательских групп (карандаш), выберите «Импорт» и укажите скачанный JSON. Оставьте включёнными все семь групп.

Для **Final** выберите **Напрямую**. На главном экране выберите прокси-сервер. Проверьте загрузку удалённых списков в разделе проверки правил. Если список не загрузился, часть соединений может пойти напрямую.

## Clash Verge Rev

В разделе «Прокси» выберите сервер в обеих группах. `PROXY` обслуживает основной список, `PRIVATE` — Claude и ChatGPT. По умолчанию в обеих группах выбран `REJECT`, поэтому до выбора сервера эти подключения не работают.

Для рекламы, угроз, азартных игр и своих блокировок есть отдельные переключатели. Телеметрия Windows, Android и Apple настраивается для каждой системы отдельно. `REJECT` блокирует соединение, `PASS` передаёт его следующему правилу. Изменения действуют для новых соединений. Список азартных игр подключён только в Clash.

## Свои правила и обновления

Добавляйте домены в [block.txt](block.txt) для блокировки или в [whitelist.txt](whitelist.txt) для исключения. Указывайте по одному домену на строку без `https://` и масок. Например, исключение для `api.example.org` действует и на `cdn.api.example.org`, но не на `www.example.org`. Маршрут при этом не меняется.

[GitHub Actions](https://github.com/pastesolutions/ru-routing-rules/actions/workflows/check.yml) пересобирает списки ежедневно в 04:21 UTC. После изменения исключений или порядка правил заново импортируйте профиль.

Списки составлены по данным [ITDog](https://github.com/itdoginfo/allow-domains), RunetFreedom ([домены](https://github.com/runetfreedom/russia-blocked-geosite), [IP-сети](https://github.com/runetfreedom/russia-blocked-geoip)), [Public Suffix List](https://publicsuffix.org/list/) и [HaGeZi](https://github.com/hagezi/dns-blocklists) ([GPLv3](LICENSE-HaGeZi)).
