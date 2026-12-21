// Each workshop pairs two guided concepts with a decision and a home assessment.
export const course=[
{
 title:'Du marché au frigo',time:25,recipe:'coleslaw',name:'Coleslaw',guide:'Tailler une julienne',
 lessons:[
 ['Contrôler la livraison','Compare les produits à ta liste. Vérifie les quantités, les dates, les emballages et les consignes de conservation. Isole un produit qui fuit ou dont le froid est incertain. Note le lot et signale l’écart avant de l’utiliser.'],
 ['Organiser le froid','Range les produits les plus urgents devant. Garde la zone la plus froide entre 0 et 4 °C et respecte les indications des emballages. Sépare les aliments crus des préparations prêtes à servir. Lave tes mains au savon et nettoie le matériel entre les tâches.']],
 quiz:['Une barquette de viande fuit. Que fais-tu ?','Je la range avec la salade.','Je l’isole et signale le défaut.',1,'Une fuite peut souiller les aliments prêts à manger. Nettoie les surfaces touchées.'],
 task:'Prépare une salade pour deux. Avant de couper le chou, dessine les zones de rangement de ton réfrigérateur et repère la plus froide au thermomètre.',
 checks:['Dates et température vérifiées','Crudités lavées et matériel propre','Salade couverte et réservée au froid']
},
{
 title:'Prévoir les quantités',time:35,recipe:'pate-a-crepes',name:'Pâte à crêpes',guide:'Clarifier des œufs',
 lessons:[
 ['Lire une fiche technique','Repère le rendement, les ingrédients, les allergènes, le matériel et les temps de repos. Divise le nombre de portions voulu par celui de la fiche. Multiplie chaque quantité par ce coefficient. La durée de cuisson ne se multiplie pas automatiquement.'],
 ['Chiffrer et ordonner','Pour 250 g de farine à 2 € le kilo, compte 0,25 × 2 = 0,50 €. Additionne les coûts puis divise par les portions réellement obtenues. Pars de l’heure de service et remonte les étapes. Utilise les temps de repos pour ranger.']],
 quiz:['Pour passer de 4 à 6 parts, combien faut-il de lait au lieu de 300 ml ?','450 ml','600 ml',0,'Le coefficient vaut 6 ÷ 4, soit 1,5. Multiplie 300 par 1,5.'],
 task:'Adapte la fiche à ton foyer. Fais une crêpe témoin, dose les suivantes avec la même louche et calcule le prix réel par crêpe.',
 checks:['Quantités et allergènes relevés','Ordre de travail écrit','Coût par crêpe calculé']
},
{
 title:'Le poste et les taillages',time:35,recipe:'sofrito',name:'Sofrito',guide:'Tailler une brunoise',
 lessons:[
 ['Sécuriser le poste','Stabilise la planche avec un tapis antidérapant. Dégage une zone pour les produits lavés et une autre pour les parures. Crée une face plane sur le légume. Replie le bout des doigts de la main qui guide et avance lentement.'],
 ['Distinguer les coupes','Taille des plaques, puis des bâtonnets de même section pour une julienne. Recoupe-les en dés pour une brunoise. Une mirepoix est plus grosse et sert à parfumer les cuissons longues. La régularité permet une cuisson homogène.']],
 quiz:['Des dés de carotte restent durs alors que les autres fondent. Que corriges-tu en premier ?','La quantité de sel','La taille des morceaux',1,'Les gros dés demandent plus de temps pour cuire à cœur.'],
 task:'Sur une carotte, montre dix bâtonnets puis dix dés de 2 à 3 mm. Applique la même méthode aux légumes du sofrito et réserve les parures propres pour un bouillon.',
 checks:['Planche stable et poste dégagé','Dés réguliers sur dix échantillons','Parures triées et poste nettoyé']
},
{
 title:'Maîtriser les légumes',time:45,recipe:'soupe-de-courgettes',name:'Soupe de courgettes',guide:'Faire suer des légumes',
 lessons:[
 ['Choisir le transfert de chaleur','Dans une sauteuse, une couche mince de légumes laisse la vapeur s’échapper. À feu doux, fais suer sans brunir. Pour rôtir, espace les morceaux et recherche une coloration. Pour cuire à la vapeur, garde les légumes au-dessus de l’eau.'],
 ['Régler la consistance','Pique un morceau épais pour contrôler la cuisson. Réserve une partie du liquide avant de mixer. Ajoute-le ensuite par petites quantités. Avec un mixeur plongeant, maintiens la tête immergée et arrête le moteur avant de la sortir.']],
 quiz:['Comment éviter un potage trop liquide ?','Réserver du bouillon avant de mixer.','Verser tout le bouillon et saler.',0,'On peut toujours détendre une purée en ajoutant du liquide.'],
 task:'Réalise le potage et prélève deux cuillerées avant et après dilution. Compare la texture, puis choisis une garniture de saison qui apporte du contraste.',
 checks:['Base sans brunissement excessif','Texture homogène et fluide','Assaisonnement contrôlé avec une cuillère propre']
},
{
 title:'Fonds, jus et liaisons',time:100,recipe:'sauce-gravy',name:'Sauce gravy',guide:'Faire un roux blanc',
 lessons:[
 ['Construire le goût','Un fond blanc démarre sans coloration. Un fond brun tire sa profondeur des éléments rôtis. Mouille, fais frémir, écume et filtre. Pour un jus, dégraisse le récipient de cuisson et décolle les sucs avec un liquide. Écarte les sucs brûlés, qui donnent de l’amertume.'],
 ['Donner du corps','Dans un roux, mélange à poids égal farine et matière grasse. Cuis la farine avant de mouiller progressivement en fouettant. L’amidon épaissit à chaud. Une réduction concentre aussi le sel, donc rectifie seulement à la fin.']],
 quiz:['La sauce va réduire de moitié. Quand ajuster le sel ?','Au début','Après réduction',1,'L’eau s’évapore, le sel reste dans la sauce.'],
 task:'Prépare la sauce avec un fond peu salé. Compare une cuillerée avant liaison et une après. Si la sauce épaissit trop, détends-la progressivement avec le fond réservé.',
 checks:['Sucs colorés sans goût brûlé','Sauce sans grumeaux ni goût de farine','Sauce nappante et sel vérifié en fin de cuisson']
},
{
 title:'Œufs et émulsions',time:35,recipe:'oeufs-mimosa',name:'Œufs mimosa',guide:'Émulsionner une vinaigrette',
 lessons:[
 ['Observer la coagulation','La chaleur transforme les protéines de l’œuf et raffermit le blanc puis le jaune. Pour des œufs mimosa, cuis les jaunes à cœur, refroidis les œufs et écale-les proprement. Une cuisson excessive rend le blanc caoutchouteux.'],
 ['Disperser une matière grasse','Fouette une part de vinaigre avec un peu de moutarde puis verse trois parts d’huile en filet. Le fouet divise l’huile en gouttelettes. Une vinaigrette qui se sépare peut être fouettée de nouveau. Pour les œufs, utilise une mayonnaise pasteurisée conservée selon son étiquette.']],
 quiz:['Que fait le fouet dans une émulsion ?','Il disperse l’huile en fines gouttes.','Il dissout l’huile dans l’eau.',0,'Les deux phases restent distinctes à petite échelle.'],
 task:'Compare une vinaigrette avec et sans moutarde après cinq minutes. Sers-la sur quelques feuilles en accompagnement de deux demi-œufs mimosa.',
 checks:['Blanc intact et jaune entièrement cuit','Deux émulsions comparées','Garniture répartie régulièrement et tenue au froid']
},
{
 title:'Riz et féculents',time:50,recipe:'risotto',name:'Risotto',guide:'Italie · Lier un risotto',
 lessons:[
 ['Adapter la méthode au grain','Pour un pilaf, fais nacrer le riz, mouille avec une quantité mesurée puis cuis à couvert. Pour un risotto, ajoute le bouillon chaud par étapes et remue régulièrement. L’amidon libéré donne sa liaison au liquide.'],
 ['Arrêter au bon moment','Goûte un grain avec une cuillère propre. Le cœur doit résister légèrement sans être farineux. Hors du feu, incorpore la finition et remue pour lier. Garde un peu de bouillon pour ajuster au dernier instant.']],
 quiz:['Le riz est presque cuit mais la masse est compacte. Que faire ?','Prolonger à sec','Ajouter un peu de bouillon chaud',1,'Le riz continue d’absorber le liquide. Il doit rester souple au service.'],
 task:'Prépare deux portions avec un légume de saison. Note le volume absorbé et compare la fluidité au dressage puis deux minutes plus tard.',
 checks:['Volume de bouillon mesuré','Grain tendre avec une légère résistance','Risotto qui s’étale sans flaque']
},
{
 title:'Poissons et cuisson douce',time:45,recipe:'filets-de-cabillaud-a-la-moutarde',name:'Cabillaud à la moutarde',guide:'Retirer la peau',
 lessons:[
 ['Préparer les filets','Travaille sur une planche réservée au cru, avec du poisson maintenu au froid jusqu’au dernier moment. Repère les arêtes au toucher et retire-les à la pince. Vérifie les épaisseurs pour répartir les portions. Nettoie le poste avant de manipuler la garniture.'],
 ['Surveiller la partie épaisse','À épaisseur inégale, replie la pointe fine ou sépare les morceaux. Suis la cuisson au centre de la portion la plus épaisse. Pour cet exercice, vise une cuisson complète à cœur, en contrôlant la température avec une sonde propre.']],
 quiz:['Où contrôler la cuisson ?','Au centre du morceau le plus épais','Sur le bord le plus fin',0,'Le cœur de la partie épaisse chauffe le plus lentement.'],
 task:'Prépare deux filets, dresse-les à côté de la sauce pour préserver leur tenue et explique comment tu as adapté la cuisson aux épaisseurs.',
 checks:['Arêtes contrôlées et planches séparées','Cuisson complète vérifiée à cœur','Filets entiers et assiettes propres']
},
{
 title:'Viandes et volailles',time:180,recipe:'boeuf-bourguignon',name:'Bœuf bourguignon',guide:'Braiser une viande',
 lessons:[
 ['Choisir une cuisson','Un morceau riche en tissu conjonctif gagne en tendreté lors d’une cuisson longue en milieu humide. Une pièce tendre se prête à une cuisson plus courte. Saisis en petites séries pour éviter que la viande ne rende trop d’eau dans la cocotte.'],
 ['Conduire un mijotage','Déglace les sucs, mouille puis maintiens un frémissement régulier. Contrôle séparément la tendreté et la consistance de la sauce. Pour une volaille, sépare toujours cru et cuit et vérifie la cuisson à cœur avec une sonde propre, sans toucher l’os.']],
 quiz:['La sauce est prête mais le bœuf résiste à la fourchette. Que faire ?','Faire bouillir à sec','Poursuivre doucement avec assez de liquide',1,'La transformation du collagène exige du temps et de l’humidité.'],
 task:'Prépare un bourguignon. Note la pièce choisie et deux observations de texture espacées de trente minutes. Compare cette méthode à celle d’un poulet rôti.',
 checks:['Morceau et méthode justifiés','Mijotage régulier et viande tendre','Sauce dégraissée et garniture préservée']
},
{
 title:'Pâtes et cuisson au four',time:100,recipe:'quiche-lorraine',name:'Quiche lorraine',guide:'Foncer une pâte',
 lessons:[
 ['Limiter la rétraction','Sable la farine avec le beurre pour limiter le développement du gluten. Après ajout du liquide, rassemble sans pétrir longuement. Laisse reposer au froid. Abaisse en tournant régulièrement la pâte pour obtenir une épaisseur uniforme.'],
 ['Foncer sans tirer','Dépose l’abaisse dans le moule et pousse-la dans l’angle avec les doigts. Une pâte étirée se rétracte. Égoutte la garniture avant de verser l’appareil. Vérifie que le fond est cuit et que la garniture est prise au centre.']],
 quiz:['Pourquoi les bords descendent-ils souvent au four ?','La pâte a été tendue au fonçage.','Le cercle était rond.',0,'Le repos et un fonçage sans traction limitent le retrait.'],
 task:'Prépare la quiche avec une pâte brisée maison. Coupe une part après repos et observe le dessous, l’épaisseur du bord et la tenue de l’appareil.',
 checks:['Fond régulier sans trous','Bords qui tiennent et dessous cuit','Appareil pris et part nette']
},
{
 title:'Pâtisserie et textures',time:95,recipe:'gougeres',name:'Gougères',guide:'Faire une pâte à choux',
 lessons:[
 ['Dessécher la panade','Après ébullition du liquide et du beurre, ajoute la farine hors du feu en une fois. Remue à feu modéré jusqu’à ce que la pâte se détache et laisse un léger film au fond. Le dessèchement détermine combien d’œuf elle pourra absorber.'],
 ['Ajuster et pocher','Laisse la vapeur se dissiper puis incorpore les œufs battus par petites quantités. Arrête quand la pâte forme un V souple sur la spatule. Poche des pièces de même diamètre. La vapeur les gonfle et la cuisson fixe les parois.']],
 quiz:['La pâte forme déjà un V souple. Que faire du reste des œufs ?','Tout ajouter','Arrêter l’ajout',1,'La texture guide le dosage final. Une pâte trop liquide s’étale.'],
 task:'Poche douze gougères. Mesure trois diamètres, observe la levée sans ouvrir le four trop tôt et coupe une pièce pour examiner sa cavité.',
 checks:['Panade homogène','Douze pièces de taille comparable','Coque stable et intérieur développé']
},
{
 title:'Desserts et dressage',time:100,recipe:'cremes-brulees',name:'Crèmes brûlées',guide:'Cuire au bain-marie',
 lessons:[
 ['Réguler la chaleur','Une crème aux œufs demande une chaleur progressive. Mélange sans faire mousser puis filtre. Utilise des ramequins de même diamètre et répartis la même masse dans chacun. Le bain-marie atténue les écarts de chaleur.'],
 ['Préparer le contraste','Évite de déplacer un grand plat rempli d’eau brûlante. Laisse refroidir les crèmes puis place-les au froid sans dépasser deux heures à température ambiante. Sucre en couche fine juste avant de caraméliser. Garde la source de chaleur loin des textiles.']],
 quiz:['Pourquoi caraméliser au dernier instant ?','Pour garder le sucre cassant','Pour épaissir la crème au fond',0,'L’humidité de la crème ramollit le caramel avec le temps.'],
 task:'Sers deux crèmes identiques. Compare la masse des portions, la surface du caramel et la finesse de la crème sous la croûte.',
 checks:['Deux portions pesées','Crème lisse et prise','Caramel fin et cassant au service']
},
{
 title:'Le service final',time:210,recipe:'veloute-de-potimarron',name:'Velouté de potimarron',guide:'Glacer des carottes',
 lessons:[
 ['Écrire une feuille de marche','Prévois une entrée, un plat et un dessert pour deux. Choisis une garniture de ton territoire et explique sa saison. Liste les achats, les coûts et les allergènes à partir des étiquettes. Remonte depuis l’heure de service pour répartir les cuissons et les temps de repos.'],
 ['Envoyer et rendre compte','Prépare les assiettes et les ustensiles avant le dernier geste. Annonce le plat, les particularités et les éventuels retards. En cas de doute sur un allergène, suspends le service et vérifie. Après le repas, compare le coût et le temps prévus au réel, pèse les pertes et propose une correction.']],
 quiz:['Une personne signale une allergie et l’étiquette manque. Que fais-tu ?','Je retire la garniture visible.','Je suspends le service et vérifie la composition.',1,'Retirer un élément ne supprime pas le risque de contact. Ne garantis pas une composition inconnue.'],
 task:'Organise un service pour deux avec le velouté, le cabillaud et les crèmes brûlées des ateliers précédents. Adapte les produits à la saison. Demande à un convive de noter la cuisson, le contraste des textures et la régularité. Recommence le point le moins réussi.',
 checks:['Planning, coût et allergènes vérifiés','Trois services à l’heure et portions régulières','Retour du convive recueilli et correction testée']
}
];
