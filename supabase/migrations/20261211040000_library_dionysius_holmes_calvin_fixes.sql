-- library_dionysius_holmes_calvin_fixes (decision 362)
-- 1. Pseudo-Dionysius: The Complete Works (trans. Luibheid, Paulist 1987, Classics of Western Spirituality) replaces the wrong Vivekananda ISBN/publisher/year. Contents from the publisher TOC (Google Books / ecampus "Table of Contents provided by Publisher").
-- 2. The Apostolic Fathers: Holmes 3rd ed. (Baker Academic 2007) assumed; contents from Baker's own excerpt TOC ("Used by permission", 978-0-8010-3468-8).
-- 3. Calvin, Institutes (McNeill/Battles, LCC 20-21): Battles chapter titles on the right volume, from Books At a Glance's published TOC (2017). Titles only; no legitimate source for page numbers found.
-- Additive: INSERT/UPDATE only, idempotent by natural keys. title_sort_key is generated; people.aliases is NOT NULL.

-- People
INSERT INTO public.people (first_name, middle_name, last_name, aliases, created_by)
SELECT v.f, v.m, v.l, v.a, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Colm', NULL, 'Luibheid', ARRAY['Colm Luibhéid']::text[]),
	('Paul', NULL, 'Rorem', '{}'::text[]),
	('René', NULL, 'Roques', '{}'::text[]),
	('Jaroslav', NULL, 'Pelikan', '{}'::text[]),
	('Jean', NULL, 'Leclercq', '{}'::text[]),
	('Karlfried', NULL, 'Froehlich', ARRAY['Karlfried Fröhlich']::text[]),
	(NULL, NULL, 'Ignatius of Antioch', ARRAY['Ignatius']::text[]),
	(NULL, NULL, 'Polycarp of Smyrna', ARRAY['Polycarp']::text[]),
	(NULL, NULL, 'Papias of Hierapolis', ARRAY['Papias']::text[])
) AS v(f, m, l, a)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.first_name IS NOT DISTINCT FROM v.f
		AND p.middle_name IS NOT DISTINCT FROM v.m AND p.last_name = v.l
);

-- Publisher + series
INSERT INTO public.publishers (canonical_name, default_location, aliases, created_by)
SELECT 'Paulist Press', 'Mahwah, NJ', ARRAY['Paulist']::text[], 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.publishers WHERE canonical_name = 'Paulist Press' AND deleted_at IS NULL);

INSERT INTO public.series (name, abbreviation, include_in_citation, created_by)
SELECT 'Classics of Western Spirituality', 'CWS', true, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.series s WHERE s.deleted_at IS NULL AND (s.name = 'Classics of Western Spirituality' OR s.abbreviation = 'CWS'));

-- 1. Pseudo-Dionysius
UPDATE public.books b SET
	title = 'Pseudo-Dionysius', subtitle = 'The Complete Works',
	publisher = 'Paulist Press', publisher_id = pu.id, publisher_location = 'New York',
	year = 1987, isbn = '9780809128389', page_count = 318,
	series_id = s.id, volume_number = NULL,
	needs_review = false, needs_review_note = NULL,
	personal_notes = COALESCE(b.personal_notes, 'Trans. Colm Luibheid; foreword, notes, and translation collaboration by Paul Rorem; preface by René Roques; introductions by Jaroslav Pelikan, Jean Leclercq, and Karlfried Froehlich. Copyright page: Paulist Press, New York/Mahwah, 1987.'),
	updated_at = now()
FROM public.publishers pu, public.series s
WHERE b.id = '5e8661d6-265b-4bf3-8885-ab0de9f5a595' AND b.deleted_at IS NULL
	AND pu.canonical_name = 'Paulist Press' AND pu.deleted_at IS NULL
	AND s.name = 'Classics of Western Spirituality' AND s.deleted_at IS NULL;

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '5e8661d6-265b-4bf3-8885-ab0de9f5a595'::uuid, p.id, 'translator', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Colm' AND p.last_name = 'Luibheid'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '5e8661d6-265b-4bf3-8885-ab0de9f5a595' AND ba.person_id = p.id AND ba.role = 'translator');


-- Pseudo-Dionysius contents: 10 entries
INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
SELECT v.t, '5e8661d6-265b-4bf3-8885-ab0de9f5a595'::uuid, v.ps, NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
	timestamptz '2026-12-11 08:00:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:00:00+00' + (v.o * interval '1 millisecond')
FROM (VALUES
(0,'Foreword',1),
(1,'Preface',5),
(2,'The Odyssey of Dionysian Spirituality',11),
(3,'Influence and Noninfluence of Dionysius in the Western Middle Ages',25),
(4,'Pseudo-Dionysius and the Reformation of the Sixteenth Century',33),
(5,'The Divine Names',47),
(6,'The Mystical Theology',133),
(7,'The Celestial Hierarchy',143),
(8,'The Ecclesiastical Hierarchy',193),
(9,'The Letters',261)
) AS v(o, t, ps)
WHERE NOT EXISTS (SELECT 1 FROM public.essays e WHERE e.parent_book_id = '5e8661d6-265b-4bf3-8885-ab0de9f5a595' AND e.essay_title = v.t AND e.deleted_at IS NULL);
INSERT INTO public.essay_authors (essay_id, person_id, role, sort_order)
SELECT e.id, p.id, v.r, v.k
FROM (VALUES
('Foreword','Paul','Rorem','author',0),
('Preface','René','Roques','author',0),
('The Odyssey of Dionysian Spirituality','Jaroslav','Pelikan','author',0),
('Influence and Noninfluence of Dionysius in the Western Middle Ages','Jean','Leclercq','author',0),
('Pseudo-Dionysius and the Reformation of the Sixteenth Century','Karlfried','Froehlich','author',0)
) AS v(t, f, l, r, k)
JOIN public.essays e ON e.parent_book_id = '5e8661d6-265b-4bf3-8885-ab0de9f5a595' AND e.essay_title = v.t AND e.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL AND p.first_name IS NOT DISTINCT FROM v.f AND p.last_name = v.l AND p.middle_name IS NULL
WHERE NOT EXISTS (SELECT 1 FROM public.essay_authors ea WHERE ea.essay_id = e.id AND ea.person_id = p.id AND ea.role = v.r);

-- 2. Apostolic Fathers (Holmes 3rd ed. assumed). Holmes is "edited and translated by": stored as editor (the formatter has no "ed. and trans." form; a second translator row would print his name twice).
UPDATE public.books b SET
	edition = '3rd ed.', publisher = 'Baker Academic', publisher_id = '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc'::uuid,
	publisher_location = 'Grand Rapids, MI', year = 2007, original_year = NULL, isbn = '9780801034688',
	needs_review = true, needs_review_note = 'Assumed 3rd ed. 2007; Parker to confirm edition.', updated_at = now()
WHERE b.id = '01102392-6081-4eac-b25e-5e1da05a0a4e' AND b.deleted_at IS NULL;

UPDATE public.book_authors ba SET role = 'editor'
WHERE ba.book_id = '01102392-6081-4eac-b25e-5e1da05a0a4e' AND ba.person_id = '8e0cae32-c21f-4358-8881-2976a0b6d5ef' AND ba.role = 'author'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors x WHERE x.book_id = ba.book_id AND x.person_id = ba.person_id AND x.role = 'editor');

-- Apostolic Fathers contents: 24 entries
INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
SELECT v.t, '01102392-6081-4eac-b25e-5e1da05a0a4e'::uuid, v.ps, NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
	timestamptz '2026-12-11 08:01:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:01:00+00' + (v.o * interval '1 millisecond')
FROM (VALUES
(0,'Introduction',3),
(1,'First Clement',33),
(2,'Second Clement',132),
(3,'The Letters of Ignatius: Introduction',166),
(4,'Ignatius, To the Ephesians',182),
(5,'Ignatius, To the Magnesians',202),
(6,'Ignatius, To the Trallians',214),
(7,'Ignatius, To the Romans',224),
(8,'Ignatius, To the Philadelphians',236),
(9,'Ignatius, To the Smyrnaeans',248),
(10,'Ignatius, To Polycarp',262),
(11,'The Letter of Polycarp to the Philippians',272),
(12,'The Martyrdom of Polycarp',298),
(13,'The Didache',334),
(14,'The Epistle of Barnabas',370),
(15,'The Shepherd of Hermas',442),
(16,'The Shepherd of Hermas: Visions',454),
(17,'The Shepherd of Hermas: Commandments',504),
(18,'The Shepherd of Hermas: Parables',556),
(19,'The Epistle to Diognetus and the Fragment of Quadratus: Introduction',686),
(20,'The Epistle to Diognetus',694),
(21,'The Fragment of Quadratus',720),
(22,'Fragments of Papias',722),
(23,'The Traditions of the Elders',768)
) AS v(o, t, ps)
WHERE NOT EXISTS (SELECT 1 FROM public.essays e WHERE e.parent_book_id = '01102392-6081-4eac-b25e-5e1da05a0a4e' AND e.essay_title = v.t AND e.deleted_at IS NULL);
INSERT INTO public.essay_authors (essay_id, person_id, role, sort_order)
SELECT e.id, p.id, v.r, v.k
FROM (VALUES
('Ignatius, To the Ephesians',NULL,'Ignatius of Antioch','author',0),
('Ignatius, To the Magnesians',NULL,'Ignatius of Antioch','author',0),
('Ignatius, To the Trallians',NULL,'Ignatius of Antioch','author',0),
('Ignatius, To the Romans',NULL,'Ignatius of Antioch','author',0),
('Ignatius, To the Philadelphians',NULL,'Ignatius of Antioch','author',0),
('Ignatius, To the Smyrnaeans',NULL,'Ignatius of Antioch','author',0),
('Ignatius, To Polycarp',NULL,'Ignatius of Antioch','author',0),
('The Letter of Polycarp to the Philippians',NULL,'Polycarp of Smyrna','author',0),
('Fragments of Papias',NULL,'Papias of Hierapolis','author',0)
) AS v(t, f, l, r, k)
JOIN public.essays e ON e.parent_book_id = '01102392-6081-4eac-b25e-5e1da05a0a4e' AND e.essay_title = v.t AND e.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL AND p.first_name IS NOT DISTINCT FROM v.f AND p.last_name = v.l AND p.middle_name IS NULL
WHERE NOT EXISTS (SELECT 1 FROM public.essay_authors ea WHERE ea.essay_id = e.id AND ea.person_id = p.id AND ea.role = v.r);

-- 3. Calvin, Institutes (McNeill/Battles). Vol. 1 = front matter + I.1-III.19; vol. 2 = III.20-IV.20.

-- Institutes vol. 1: 57 entries
INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
SELECT v.t, 'd361cec2-6689-41c2-a27a-e940f5adf65b'::uuid, v.ps, NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
	timestamptz '2026-12-11 08:02:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:02:00+00' + (v.o * interval '1 millisecond')
FROM (VALUES
(0,'John Calvin to the Reader, 1559',NULL),
(1,'Subject Matter of the Present Work',NULL),
(2,'Prefatory Address to King Francis I of France',NULL),
(3,'Book 1, Chapter 1: The Knowledge of God and That of Ourselves Are Connected. How They Are Interrelated',NULL),
(4,'Book 1, Chapter 2: What It Is to Know God, and to What Purpose the Knowledge of Him Tends',NULL),
(5,'Book 1, Chapter 3: The Knowledge of God Has Been Naturally Implanted in the Minds of Men',NULL),
(6,'Book 1, Chapter 4: This Knowledge Is Either Smothered or Corrupted, Partly by Ignorance, Partly by Malice',NULL),
(7,'Book 1, Chapter 5: The Knowledge of God Shines Forth in the Fashioning of the Universe and the Continuing Government of It',NULL),
(8,'Book 1, Chapter 6: Scripture Is Needed as Guide and Teacher for Anyone Who Would Come to God the Creator',NULL),
(9,'Book 1, Chapter 7: Scripture Must Be Confirmed by the Witness of the Spirit. Thus May Its Authority Be Established as Certain; and It Is a Wicked Falsehood that Its Credibility Depends on the Judgment of the Church',NULL),
(10,'Book 1, Chapter 8: So Far as Human Reason Goes, Sufficiently Firm Proofs Are at Hand to Establish the Credibility of Scripture',NULL),
(11,'Book 1, Chapter 9: Fanatics, Abandoning Scripture and Flying Over to Revelation, Cast Down All the Principles of Godliness',NULL),
(12,'Book 1, Chapter 10: Scripture, to Correct All Superstition, Has Set the True God Alone Over Against All the Gods of the Heathen',NULL),
(13,'Book 1, Chapter 11: It Is Unlawful to Attribute a Visible Form to God, and Generally Whoever Sets Up Idols Revolts Against the True God',NULL),
(14,'Book 1, Chapter 12: How God Is to Be So Distinguished from Idols that Perfect Honor May Be Given to Him Alone',NULL),
(15,'Book 1, Chapter 13: In Scripture, from the Creation Onward, We Are Taught One Essence of God, Which Contains Three Persons',NULL),
(16,'Book 1, Chapter 14: Even in the Creation of the Universe and of All Things, Scripture by Unmistakable Marks Distinguishes the True God from False Gods',NULL),
(17,'Book 1, Chapter 15: Discussion of Human Nature as Created, of the Faculties of the Soul, of the Image of God, of Free Will, and of the Original Integrity of Man’s Nature',NULL),
(18,'Book 1, Chapter 16: God by His Power Nourishes and Maintains the World Created by Him, and Rules Its Several Parts by His Providence',NULL),
(19,'Book 1, Chapter 17: How We May Apply This Doctrine to Our Greatest Benefit',NULL),
(20,'Book 1, Chapter 18: God So Uses the Works of the Ungodly, and So Bends Their Minds to Carry Out His Judgments, that He Remains Pure from Every Stain',NULL),
(21,'Book 2, Chapter 1: By the Fall and Revolt of Adam the Whole Human Race Was Delivered to the Curse, and Degenerated from Its Original Condition; the Doctrine of Original Sin',NULL),
(22,'Book 2, Chapter 2: Man Has Now Been Deprived of Freedom of Choice and Bound Over to Miserable Servitude',NULL),
(23,'Book 2, Chapter 3: Only Damnable Things Come Forth from Man’s Corrupt Nature',NULL),
(24,'Book 2, Chapter 4: How God Works in Men’s Hearts',NULL),
(25,'Book 2, Chapter 5: Refutation of the Objections Commonly Put Forward in Defense of Free Will',NULL),
(26,'Book 2, Chapter 6: Fallen Man Ought to Seek Redemption in Christ',NULL),
(27,'Book 2, Chapter 7: The Law Was Given, Not to Restrain the Folk of the Old Covenant Under Itself, but to Foster Hope of Salvation in Christ Until His Coming',NULL),
(28,'Book 2, Chapter 8: Explanation of the Moral Law (the Ten Commandments)',NULL),
(29,'Book 2, Chapter 9: Christ, Although He Was Known to the Jews Under the Law, Was at Length Clearly Revealed Only in the Gospel',NULL),
(30,'Book 2, Chapter 10: The Similarity of the Old and New Testaments',NULL),
(31,'Book 2, Chapter 11: The Difference Between the Two Testaments',NULL),
(32,'Book 2, Chapter 12: Christ Had to Become Man in Order to Fulfill the Office of Mediator',NULL),
(33,'Book 2, Chapter 13: Christ Assumed the True Substance of Human Flesh',NULL),
(34,'Book 2, Chapter 14: How the Two Natures of the Mediator Make One Person',NULL),
(35,'Book 2, Chapter 15: To Know the Purpose for Which Christ Was Sent by the Father, and What He Conferred Upon Us, We Must Look Above All at Three Things in Him: The Prophetic Office, Kingship, and Priesthood',NULL),
(36,'Book 2, Chapter 16: How Christ Has Fulfilled the Function of Redeemer to Acquire Salvation for Us. Here, also, His Death and Resurrection Are Discussed, as Well as His Ascent Into Heaven',NULL),
(37,'Book 2, Chapter 17: Christ Rightly and Properly Said to Have Merited God’s Grace and Salvation for Us',NULL),
(38,'Book 3, Chapter 1: The Things Spoken Concerning Christ Profit Us by the Secret Working of the Spirit',NULL),
(39,'Book 3, Chapter 2: Faith: Its Definition Set Forth, and Its Properties Explained',NULL),
(40,'Book 3, Chapter 3: Our Regeneration by Faith: Repentance',NULL),
(41,'Book 3, Chapter 4: How Far from the Purity of the Gospel Is All That the Sophists in Their Schools Prate About Repentance; Discussion of Confession and Satisfaction',NULL),
(42,'Book 3, Chapter 5: The Supplements That They Add to Satisfactions, Namely, Indulgences and Purgatory',NULL),
(43,'Book 3, Chapter 6: The Life of the Christian Man; and First, by What Arguments Scripture Urges Us to It',NULL),
(44,'Book 3, Chapter 7: The Sum of the Christian Life: The Denial of Ourselves',NULL),
(45,'Book 3, Chapter 8: Bearing the Cross, a Part of Self-Denial',NULL),
(46,'Book 3, Chapter 9: Meditation on the Future Life',NULL),
(47,'Book 3, Chapter 10: How We Must Use the Present Life and Its Helps',NULL),
(48,'Book 3, Chapter 11: Justification by Faith: First the Definition of the Word and of the Matter',NULL),
(49,'Book 3, Chapter 12: We Must Lift Up Our Minds to God’s Judgment Seat that We May Be Firmly Convinced of His Free Justification',NULL),
(50,'Book 3, Chapter 13: Two Things to Be Noted in Free Justification',NULL),
(51,'Book 3, Chapter 14: The Beginning of Justification and Its Continual Progress',NULL),
(52,'Book 3, Chapter 15: Boasting About the Merits of Works Destroys Our Praise of God for Having Bestowed Righteousness, as Well as Our Assurance of Salvation',NULL),
(53,'Book 3, Chapter 16: Refutation of the False Accusations by Which the Papists Try to Cast Odium Upon This Doctrine',NULL),
(54,'Book 3, Chapter 17: The Agreement of the Promises of the Law and of the Gospel',NULL),
(55,'Book 3, Chapter 18: Works Righteousness Is Wrongly Inferred from Reward',NULL),
(56,'Book 3, Chapter 19: Christian Freedom',NULL)
) AS v(o, t, ps)
WHERE NOT EXISTS (SELECT 1 FROM public.essays e WHERE e.parent_book_id = 'd361cec2-6689-41c2-a27a-e940f5adf65b' AND e.essay_title = v.t AND e.deleted_at IS NULL);

-- Institutes vol. 2: 26 entries
INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
SELECT v.t, 'a60309ed-1172-4da0-acdd-daa3c0bee404'::uuid, v.ps, NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
	timestamptz '2026-12-11 08:03:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:03:00+00' + (v.o * interval '1 millisecond')
FROM (VALUES
(0,'Book 3, Chapter 20: Prayer, Which Is the Chief Exercise of Faith, by Which We Daily Receive God’s Benefits',NULL),
(1,'Book 3, Chapter 21: Eternal Election, by Which God Has Predestined Some to Salvation, Others to Destruction',NULL),
(2,'Book 3, Chapter 22: Confirmation of This Doctrine from Scriptural Testimonies',NULL),
(3,'Book 3, Chapter 23: Refutation of the False Accusations with Which This Doctrine Has Always Been Unjustly Burdened',NULL),
(4,'Book 3, Chapter 24: Election Is Confirmed by God’s Call; Moreover, the Wicked Bring Upon Themselves the Just Destruction to Which They Are Destined',NULL),
(5,'Book 3, Chapter 25: The Final Resurrection',NULL),
(6,'Book 4, Chapter 1: The True Church with Which as Mother of All the Godly We Must Keep Unity',NULL),
(7,'Book 4, Chapter 2: A Comparison of the False and the True Church',NULL),
(8,'Book 4, Chapter 3: The Doctors and Ministers of the Church, Their Election and Office',NULL),
(9,'Book 4, Chapter 4: The Condition of the Ancient Church, and the Kind of Government in Use Before the Papacy',NULL),
(10,'Book 4, Chapter 5: The Ancient Form of Government Was Completely Overthrown by the Tyranny of the Papacy',NULL),
(11,'Book 4, Chapter 6: The Primacy of the Roman See',NULL),
(12,'Book 4, Chapter 7: The Origin and Growth of the Roman Papacy Until It Raised Itself to Such a Height that the Freedom of the Church Was Oppressed, and All Restraint Overthrown',NULL),
(13,'Book 4, Chapter 8: The Power of the Church with Respect to Articles of Faith; and How in the Papacy, with Unbridled License, the Church Has Been Led to Corrupt All Purity of Doctrine',NULL),
(14,'Book 4, Chapter 9: Councils and Their Authority',NULL),
(15,'Book 4, Chapter 10: The Power of Making Laws, in Which the Pope, with His Supporters, Has Exercised Upon Souls the Most Savage Tyranny and Butchery',NULL),
(16,'Book 4, Chapter 11: The Jurisdiction of the Church and Its Abuse as Seen in the Papacy',NULL),
(17,'Book 4, Chapter 12: The Discipline of the Church: Its Chief Use in Censures and Excommunication',NULL),
(18,'Book 4, Chapter 13: Vows; and How Everyone Rashly Taking Them Has Miserably Entangled Himself',NULL),
(19,'Book 4, Chapter 14: The Sacraments',NULL),
(20,'Book 4, Chapter 15: Baptism',NULL),
(21,'Book 4, Chapter 16: Infant Baptism Best Accords with Christ’s Institution and the Nature of the Sign',NULL),
(22,'Book 4, Chapter 17: The Sacred Supper of Christ, and What It Brings to Us',NULL),
(23,'Book 4, Chapter 18: The Papal Mass, a Sacrilege by Which Christ’s Supper Was Not Only Profaned but Annihilated',NULL),
(24,'Book 4, Chapter 19: The Five Other Ceremonies, Falsely Termed Sacraments; Although Commonly Considered Sacraments Hitherto, They Are Proved Not to Be Such, and Their Real Nature Is Shown',NULL),
(25,'Book 4, Chapter 20: Civil Government',NULL)
) AS v(o, t, ps)
WHERE NOT EXISTS (SELECT 1 FROM public.essays e WHERE e.parent_book_id = 'a60309ed-1172-4da0-acdd-daa3c0bee404' AND e.essay_title = v.t AND e.deleted_at IS NULL);
