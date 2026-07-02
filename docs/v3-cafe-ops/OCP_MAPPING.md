# Cafe Ops OCP Mapping

| OCP concept | Cafe game object | On-screen behavior |
|---|---|---|
| Namespace | Cafe zone | Espresso, Cold Bar, Bakery |
| Pod | Active worker/cup/order instance | Many simultaneous moving units |
| Service | Menu item production line | Latte, tea, cake, sandwich lines |
| Route | Pickup lane | Orders leave through pickup counter |
| Events/Alerts | Order wave / steam leak | Queue spike and machine fault create visible operational incidents |
| Logs | Order ticket trail | Tickets reveal where failure started |
| Metrics | Mood/heat/wait bars | Shows pressure without dashboard screen |
| Build/Image | Prep station | Creates new ready-to-serve item batch |
| Risk action | Turbo shift | Faster service creates heat cost |
| Guardrails | Wrong station penalty | Incorrect routing remains allowed but visibly damages the run |
| Verification | Canary order | Small test order proves route is healthy |

Live gameplay must use cafe language. OCP terms appear only in the result screen.
